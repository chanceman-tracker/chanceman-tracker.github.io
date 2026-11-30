import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import Bunzip from "seek-bzip";

// Compares the tracker item lists against the items the Chance Man plugin can roll.
//
// In-game, the plugin builds its roll pool at login from the client's item definitions:
// every item flagged GE-tradeable, plus poisonable weapon variants, minus its own filter lists.
// This script rebuilds that same pool without the game:
//   1. Item definitions come from the live game cache, as archived by OpenRS2. OpenRS2 downloads
//      each new cache straight from Jagex's servers, usually within ~15 minutes of a game update.
//   2. The plugin's filter lists are read from the plugin source on GitHub, pinned to the commit
//      the RuneLite Plugin Hub currently ships.
//   3. The ItemID.NAME constants in those filters are resolved to numeric ids with RuneLite's
//      gameval ItemID.java.
// The OSRS Wiki prices mapping is only used for wiki-style item names and for comparison.

const DEFAULT_ITEMS_PATH = "public/data/items.json";
const DEFAULT_F2P_ITEMS_PATH = "public/data/items_f2p.json";
const DEFAULT_MAPPING_URL = "https://prices.runescape.wiki/api/v1/osrs/mapping";
const DEFAULT_PREVIEW_LIMIT = 50;
const DEFAULT_REPORT_PATH = "scripts/item-mapping-coverage-report.json";
const DEFAULT_CACHE_DIR = "scripts/.cache/plugin-filters";
const DEFAULT_RUNELITE_REF = "master";
const USER_AGENT = "chanceman-tracker item coverage checker";

const PLUGIN_HUB_ENTRY_URL = "https://raw.githubusercontent.com/runelite/plugin-hub/master/plugins/chance-man";
const FALLBACK_PLUGIN_REPO = "ChunkyAtlas/chance-man";
const PLUGIN_FILTERS_DIR = "src/main/java/com/chanceman/filters";
const RUNELITE_REPO = "runelite/runelite";
const RUNELITE_ITEM_ID_PATH = "runelite-api/src/main/java/net/runelite/api/gameval/ItemID.java";

const OPENRS2_BASE_URL = "https://archive.openrs2.org";
const CONFIG_ARCHIVE = 2;
const ITEM_CONFIG_GROUP = 10;
const REFERENCE_TABLE_ARCHIVE = 255;

// ChanceManPlugin.refreshTradeableItems loops item ids 0..39999.
const PLUGIN_ITEM_ID_LIMIT = 40000;

// Plugin filter files, with a minimum id count used as a sanity check against broken parsing.
const PLUGIN_FILTERS = [
    { key: "blocked", file: "BlockedItems.java", minIds: 100 },
    { key: "flatpacks", file: "Flatpacks.java", minIds: 20 },
    { key: "itemSets", file: "ItemSets.java", minIds: 20 },
    { key: "f2pTradeOnly", file: "FreeToPlayBlockedItems.java", minIds: 20 },
    { key: "poisonWeapons", file: "PoisonWeapons.java", minIds: 50 }
];
const MIN_RUNELITE_ITEM_CONSTANTS = 10000;
const MIN_GAME_ITEMS = 30000;
const MIN_GAME_GE_TRADEABLE_ITEMS = 4000;

// Tracker-specific exceptions: items the plugin can roll that the tracker deliberately leaves out.
// Anything the plugin itself blocks does not belong here; that comes from the plugin source.
const MANUAL_IGNORED_IDS = new Set([]);

function printUsage() {
    console.log(`Usage: node scripts/check-item-mapping-coverage.mjs [options]

Options:
  --items <path>           Path to tracker items JSON. Default: ${DEFAULT_ITEMS_PATH}
  --f2p-items <path>       Path to tracker F2P items JSON. Default: ${DEFAULT_F2P_ITEMS_PATH}
  --api <url>              Wiki mapping endpoint URL. Default: ${DEFAULT_MAPPING_URL}
  --game-cache <id>        OpenRS2 cache id to read item data from. Default: latest live OSRS cache
  --plugin-ref <ref>       Chance Man commit/branch to read filters from. Default: Plugin Hub commit
  --runelite-ref <ref>     RuneLite commit/branch for ItemID.java. Default: ${DEFAULT_RUNELITE_REF}
  --cache-dir <path>       Where downloaded sources are cached. Default: ${DEFAULT_CACHE_DIR}
  --offline                Use cached game/plugin/RuneLite data only (wiki mapping is still fetched)
  --limit <number>         Number of rows to print per section. Default: ${DEFAULT_PREVIEW_LIMIT}
  --report <path>          Write full comparison report JSON. Default: ${DEFAULT_REPORT_PATH}
  --write-missing <path>   Write items missing from items.json to a JSON file
  --strict                 Exit with code 1 if coverage issues are found
  --help                   Show this help text
`);
}

const VALUE_OPTIONS = {
    "--items": "itemsPath",
    "--f2p-items": "f2pItemsPath",
    "--api": "mappingUrl",
    "--game-cache": "gameCacheId",
    "--plugin-ref": "pluginRef",
    "--runelite-ref": "runeliteRef",
    "--cache-dir": "cacheDir",
    "--limit": "previewLimit",
    "--report": "reportPath",
    "--write-missing": "writeMissingPath"
};

function parseArgs(argv) {
    const options = {
        itemsPath: DEFAULT_ITEMS_PATH,
        f2pItemsPath: DEFAULT_F2P_ITEMS_PATH,
        mappingUrl: DEFAULT_MAPPING_URL,
        gameCacheId: null,
        pluginRef: null,
        runeliteRef: DEFAULT_RUNELITE_REF,
        cacheDir: DEFAULT_CACHE_DIR,
        offline: false,
        previewLimit: DEFAULT_PREVIEW_LIMIT,
        reportPath: DEFAULT_REPORT_PATH,
        writeMissingPath: null,
        strict: false
    };

    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];

        if (arg === "--help") {
            printUsage();
            process.exit(0);
        }

        if (arg === "--strict") {
            options.strict = true;
            continue;
        }

        if (arg === "--offline") {
            options.offline = true;
            continue;
        }

        if (arg in VALUE_OPTIONS) {
            const value = argv[index + 1];
            if (!value || value.startsWith("--")) {
                throw new Error(`Missing value for ${arg}`);
            }

            if (arg === "--limit" || arg === "--game-cache") {
                const parsed = Number.parseInt(value, 10);
                if (!Number.isInteger(parsed) || parsed < 0) {
                    throw new Error(`Invalid ${arg} value "${value}"`);
                }
                options[VALUE_OPTIONS[arg]] = parsed;
            } else {
                options[VALUE_OPTIONS[arg]] = value;
            }

            index += 1;
            continue;
        }

        throw new Error(`Unknown argument "${arg}"`);
    }

    return options;
}

async function loadJsonFile(filePath) {
    const absolutePath = path.resolve(filePath);
    const raw = await readFile(absolutePath, "utf8");
    return JSON.parse(raw);
}

async function fetchResponse(url, headers = {}) {
    const response = await fetch(url, {
        headers: {
            "User-Agent": USER_AGENT,
            ...headers
        }
    });

    if (!response.ok) {
        throw new Error(`Fetch of ${url} failed with ${response.status} ${response.statusText}`);
    }

    return response;
}

async function fetchMapping(mappingUrl) {
    const response = await fetchResponse(mappingUrl);
    return response.json();
}

// ---------------------------------------------------------------------------
// Download cache
// ---------------------------------------------------------------------------

async function readCacheFile(cacheDir, key, binary) {
    try {
        return await readFile(path.join(cacheDir, key), binary ? undefined : "utf8");
    } catch (error) {
        if (error.code === "ENOENT") {
            return null;
        }
        throw error;
    }
}

async function writeCacheFile(cacheDir, key, content) {
    const filePath = path.join(cacheDir, key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, content, typeof content === "string" ? "utf8" : undefined);
}

/**
 * Returns the content at `url` (text, or a Buffer when `binary`), using the cache under `key`.
 * Immutable entries (content pinned to a commit sha or cache id) are only downloaded once.
 */
async function loadCached({ cacheDir, key, url, offline, immutable, binary = false }) {
    const cached = await readCacheFile(cacheDir, key, binary);

    if (offline) {
        if (cached === null) {
            throw new Error(`--offline was given but ${key} is not cached yet. Run once without --offline.`);
        }
        return cached;
    }

    if (immutable && cached !== null) {
        return cached;
    }

    const response = await fetchResponse(url);
    const content = binary ? Buffer.from(await response.arrayBuffer()) : await response.text();
    await writeCacheFile(cacheDir, key, content);
    return content;
}

// ---------------------------------------------------------------------------
// Game item definitions (OpenRS2 cache archive)
// ---------------------------------------------------------------------------

async function resolveGameCache(options) {
    const pointerKey = "openrs2/selected-cache.json";

    if (options.offline) {
        const pointer = await readCacheFile(options.cacheDir, pointerKey, false);
        if (!pointer) {
            throw new Error("--offline was given but no game cache was downloaded yet. Run once without --offline.");
        }
        const cache = JSON.parse(pointer);
        if (options.gameCacheId !== null && cache.id !== options.gameCacheId) {
            throw new Error(`--offline was given but game cache ${options.gameCacheId} is not the cached one (${cache.id}).`);
        }
        return cache;
    }

    const caches = await (await fetchResponse(`${OPENRS2_BASE_URL}/caches.json`)).json();
    const candidates = caches
        .filter((cache) => cache.game === "oldschool" && cache.environment === "live" && cache.timestamp)
        .sort((left, right) => right.timestamp.localeCompare(left.timestamp));

    const selected = options.gameCacheId === null
        ? candidates[0]
        : candidates.find((cache) => cache.id === options.gameCacheId);

    if (!selected) {
        throw new Error(options.gameCacheId === null
            ? "OpenRS2 lists no live Old School caches."
            : `OpenRS2 has no live Old School cache with id ${options.gameCacheId}.`);
    }

    const cache = {
        id: selected.id,
        scope: selected.scope ?? "runescape",
        timestamp: selected.timestamp,
        builds: (selected.builds ?? []).map((build) => build.minor === null ? `${build.major}` : `${build.major}.${build.minor}`)
    };
    await writeCacheFile(options.cacheDir, pointerKey, `${JSON.stringify(cache, null, 2)}\n`);
    return cache;
}

async function loadCacheGroup(options, cache, archive, group) {
    return loadCached({
        cacheDir: options.cacheDir,
        key: `openrs2/${cache.id}/${archive}-${group}.dat`,
        url: `${OPENRS2_BASE_URL}/caches/${cache.scope}/${cache.id}/archives/${archive}/groups/${group}.dat`,
        offline: options.offline,
        immutable: true,
        binary: true
    });
}

/** Unwraps a JS5 container: 1 byte compression type, 4 byte length, optional 4 byte uncompressed length. */
function decompressContainer(buffer) {
    const compression = buffer[0];
    const length = buffer.readInt32BE(1);

    if (compression === 0) {
        return buffer.subarray(5, 5 + length);
    }

    const data = buffer.subarray(9, 9 + length);
    if (compression === 1) {
        // Jagex strips the "BZh1" stream header from bzip2 data.
        return Bunzip.decode(Buffer.concat([Buffer.from("BZh1"), data]));
    }
    if (compression === 2) {
        return gunzipSync(data);
    }

    throw new Error(`Unsupported cache container compression type ${compression}`);
}

class ByteReader {
    constructor(buffer) {
        this.buffer = buffer;
        this.offset = 0;
    }

    u8() {
        return this.buffer[this.offset++];
    }

    u16() {
        const value = this.buffer.readUInt16BE(this.offset);
        this.offset += 2;
        return value;
    }

    i32() {
        const value = this.buffer.readInt32BE(this.offset);
        this.offset += 4;
        return value;
    }

    skip(bytes) {
        this.offset += bytes;
    }

    smart32(big) {
        if (big && this.buffer[this.offset] >= 128) {
            return this.i32() & 0x7fffffff;
        }
        return this.u16();
    }

    string() {
        const start = this.offset;
        while (this.buffer[this.offset] !== 0) {
            this.offset += 1;
        }
        const value = this.buffer.subarray(start, this.offset).toString("latin1");
        this.offset += 1;
        return value;
    }
}

/** Reads the file ids of one group from an archive's reference table. */
function readGroupFileIds(referenceTable, wantedGroup) {
    const reader = new ByteReader(referenceTable);
    const protocol = reader.u8();
    if (protocol < 5 || protocol > 7) {
        throw new Error(`Unsupported reference table protocol ${protocol}`);
    }
    if (protocol >= 6) {
        reader.i32(); // revision
    }

    const flags = reader.u8();
    const big = protocol >= 7;
    const groupCount = reader.smart32(big);
    const groupIds = [];
    let groupId = 0;
    for (let index = 0; index < groupCount; index += 1) {
        groupId += reader.smart32(big);
        groupIds.push(groupId);
    }

    if (flags & 0x01) reader.skip(groupCount * 4); // name hashes
    reader.skip(groupCount * 4); // checksums
    if (flags & 0x04) reader.skip(groupCount * 8); // uncompressed checksums + lengths
    if (flags & 0x02) reader.skip(groupCount * 64); // whirlpool digests
    reader.skip(groupCount * 4); // versions

    const fileCounts = [];
    for (let index = 0; index < groupCount; index += 1) {
        fileCounts.push(reader.smart32(big));
    }

    for (let index = 0; index < groupCount; index += 1) {
        const fileIds = [];
        let fileId = 0;
        for (let file = 0; file < fileCounts[index]; file += 1) {
            fileId += reader.smart32(big);
            fileIds.push(fileId);
        }
        if (groupIds[index] === wantedGroup) {
            return fileIds;
        }
    }

    throw new Error(`Group ${wantedGroup} not found in reference table`);
}

/** Splits a decompressed multi-file group into one buffer per file. */
function splitGroup(data, fileCount) {
    const chunkCount = data[data.length - 1];
    const tableStart = data.length - 1 - chunkCount * fileCount * 4;
    const sizes = new Array(fileCount).fill(0);

    let tableOffset = tableStart;
    for (let chunk = 0; chunk < chunkCount; chunk += 1) {
        let size = 0;
        for (let file = 0; file < fileCount; file += 1) {
            size += data.readInt32BE(tableOffset);
            tableOffset += 4;
            sizes[file] += size;
        }
    }

    const files = sizes.map((size) => Buffer.alloc(size));
    const written = new Array(fileCount).fill(0);
    let dataOffset = 0;
    tableOffset = tableStart;
    for (let chunk = 0; chunk < chunkCount; chunk += 1) {
        let size = 0;
        for (let file = 0; file < fileCount; file += 1) {
            size += data.readInt32BE(tableOffset);
            tableOffset += 4;
            data.copy(files[file], written[file], dataOffset, dataOffset + size);
            written[file] += size;
            dataOffset += size;
        }
    }

    return files;
}

const U16_ITEM_OPCODES = new Set([1, 4, 5, 6, 7, 8, 24, 26, 75, 78, 79, 90, 91, 92, 93, 94, 95, 97, 99, 110, 111, 112, 139, 140, 148]);
const I32_ITEM_OPCODES = new Set([12, 44, 46, 47, 49, 50, 51, 52, 53, 54]);
const U8_ITEM_OPCODES = new Set([13, 14, 27, 42, 113, 114, 115]);
const FLAG_ITEM_OPCODES = new Set([11, 15, 160, 251]);

/**
 * Decodes the fields this script needs from one item definition.
 * Opcodes follow RuneLite's cache ItemLoader; opcode 65 is the GE-tradeable flag that
 * ItemComposition.isGeTradeable() returns. Noted items don't inherit it and placeholders clear it,
 * so the item's own definition is enough.
 */
function decodeItemDefinition(buffer) {
    const reader = new ByteReader(buffer);
    const item = { name: "null", members: false, geTradeable: false };

    for (;;) {
        const opcode = reader.u8();

        if (opcode === 0) {
            return item;
        } else if (opcode === 2) {
            item.name = reader.string();
        } else if (opcode === 16) {
            item.members = true;
        } else if (opcode === 65) {
            item.geTradeable = true;
        } else if (U16_ITEM_OPCODES.has(opcode) || opcode === 98 || opcode === 149) {
            reader.u16();
        } else if (I32_ITEM_OPCODES.has(opcode)) {
            reader.i32();
        } else if (U8_ITEM_OPCODES.has(opcode)) {
            reader.u8();
        } else if (FLAG_ITEM_OPCODES.has(opcode)) {
            // no payload
        } else if (opcode === 3 || opcode === 9 || (opcode >= 30 && opcode < 40)) {
            reader.string();
        } else if (opcode === 23 || opcode === 25) {
            reader.u16();
            reader.u8();
        } else if (opcode === 45 || opcode === 48) {
            reader.i32();
            reader.u8();
        } else if (opcode === 40 || opcode === 41) {
            reader.skip(reader.u8() * 4);
        } else if (opcode === 43) {
            reader.u8();
            while (reader.u8() !== 0) {
                reader.string();
            }
        } else if (opcode >= 100 && opcode < 110) {
            reader.skip(4);
        } else if (opcode === 161) {
            reader.skip(reader.u16() * 2);
        } else if (opcode === 200) {
            reader.u8();
            reader.u8();
            reader.string();
        } else if (opcode === 201 || opcode === 202) {
            reader.u8();
            reader.u16();
            if (opcode === 202) {
                reader.u16();
            }
            reader.u16();
            reader.i32();
            reader.i32();
            reader.string();
        } else if (opcode === 249) {
            const count = reader.u8();
            for (let index = 0; index < count; index += 1) {
                const type = reader.u8();
                reader.skip(3); // param id
                if (type === 1) {
                    reader.string();
                } else if (type === 2) {
                    reader.skip(8);
                } else {
                    reader.i32();
                }
            }
        } else {
            throw new Error(`unknown item opcode ${opcode}`);
        }
    }
}

async function loadGameItems(options) {
    const cache = await resolveGameCache(options);
    const referenceTable = decompressContainer(await loadCacheGroup(options, cache, REFERENCE_TABLE_ARCHIVE, CONFIG_ARCHIVE));
    const fileIds = readGroupFileIds(referenceTable, ITEM_CONFIG_GROUP);
    const files = splitGroup(decompressContainer(await loadCacheGroup(options, cache, CONFIG_ARCHIVE, ITEM_CONFIG_GROUP)), fileIds.length);

    const items = new Map();
    const failures = [];
    for (let index = 0; index < fileIds.length; index += 1) {
        try {
            items.set(fileIds[index], decodeItemDefinition(files[index]));
        } catch (error) {
            failures.push(`${fileIds[index]}: ${error.message}`);
        }
    }

    if (failures.length > 0) {
        throw new Error(
            `${failures.length} item definition(s) in game cache ${cache.id} could not be decoded ` +
            `(first: ${failures[0]}). The game probably added a new item field; update decodeItemDefinition ` +
            "to match RuneLite's cache ItemLoader."
        );
    }

    const geTradeableCount = [...items.values()].filter((item) => item.geTradeable).length;
    if (items.size < MIN_GAME_ITEMS || geTradeableCount < MIN_GAME_GE_TRADEABLE_ITEMS) {
        throw new Error(
            `Game cache ${cache.id} decoded to ${items.size} items with ${geTradeableCount} GE-tradeable ` +
            `(expected at least ${MIN_GAME_ITEMS} / ${MIN_GAME_GE_TRADEABLE_ITEMS}). The cache format probably changed.`
        );
    }

    return { cache, items, geTradeableCount, maxItemId: Math.max(...items.keys()) };
}

// ---------------------------------------------------------------------------
// Plugin filters (plugin source + RuneLite ItemID constants)
// ---------------------------------------------------------------------------

function parseGithubRepo(repositoryUrl) {
    const match = /github\.com[/:]([^/]+\/[^/.]+?)(?:\.git)?\/?$/.exec(repositoryUrl.trim());
    if (!match) {
        throw new Error(`Cannot read a GitHub repository from "${repositoryUrl}"`);
    }
    return match[1];
}

async function resolvePluginSource(options) {
    const hubEntry = await loadCached({
        cacheDir: options.cacheDir,
        key: "plugin-hub/chance-man.properties",
        url: PLUGIN_HUB_ENTRY_URL,
        offline: options.offline,
        immutable: false
    });

    const properties = Object.fromEntries(
        hubEntry
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line && !line.startsWith("#") && line.includes("="))
            .map((line) => [line.slice(0, line.indexOf("=")).trim(), line.slice(line.indexOf("=") + 1).trim()])
    );

    const repo = properties.repository ? parseGithubRepo(properties.repository) : FALLBACK_PLUGIN_REPO;
    const hubCommit = properties.commit ?? null;
    const ref = options.pluginRef ?? hubCommit;

    if (!ref) {
        throw new Error("Plugin Hub entry has no commit; pass --plugin-ref explicitly.");
    }

    return { repo, ref, hubCommit, pinned: /^[0-9a-f]{40}$/i.test(ref) };
}

async function resolveRuneliteSha(options) {
    const pointerKey = `runelite/refs/${options.runeliteRef}.sha`;

    if (/^[0-9a-f]{40}$/i.test(options.runeliteRef)) {
        return options.runeliteRef;
    }

    if (options.offline) {
        const cachedSha = await readCacheFile(options.cacheDir, pointerKey, false);
        if (!cachedSha) {
            throw new Error(`--offline was given but RuneLite ref "${options.runeliteRef}" was never resolved. Run once without --offline.`);
        }
        return cachedSha.trim();
    }

    const response = await fetchResponse(
        `https://api.github.com/repos/${RUNELITE_REPO}/commits/${encodeURIComponent(options.runeliteRef)}`,
        { Accept: "application/vnd.github.sha" }
    );
    const sha = (await response.text()).trim();
    if (!/^[0-9a-f]{40}$/i.test(sha)) {
        throw new Error(`Unexpected response resolving RuneLite ref "${options.runeliteRef}": ${sha.slice(0, 200)}`);
    }

    await writeCacheFile(options.cacheDir, pointerKey, `${sha}\n`);
    return sha;
}

/** Reads the top-level `public static final int NAME = 123;` constants (nested Cert/Placeholder classes are indented deeper). */
function parseItemIdConstants(source) {
    const constants = new Map();
    for (const match of source.matchAll(/^\tpublic static final int (\w+) = (\d+);/gm)) {
        constants.set(match[1], Number.parseInt(match[2], 10));
    }

    if (constants.size < MIN_RUNELITE_ITEM_CONSTANTS) {
        throw new Error(
            `Only ${constants.size} constants parsed from RuneLite ItemID.java (expected at least ${MIN_RUNELITE_ITEM_CONSTANTS}). ` +
            "The file format probably changed; update parseItemIdConstants."
        );
    }

    return constants;
}

function stripJavaComments(source) {
    return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

/** Resolves every item id in a plugin filter file: ItemID.NAME references and raw numeric ids. */
function extractFilterIds(filter, source, constants) {
    let code = stripJavaComments(source);

    if (filter.key === "poisonWeapons") {
        // WEAPON_POISON(ItemID.WEAPON_POISON) etc. are unlock prerequisites, not poisonable weapons.
        code = code.replace(/\bWEAPON_POISON\w*\s*\([^)]*\)/g, "");
    }

    const ids = new Set();
    const unresolved = new Set();
    for (const match of code.matchAll(/\bItemID\.(\w+)/g)) {
        const id = constants.get(match[1]);
        if (id === undefined) {
            unresolved.add(match[1]);
        } else {
            ids.add(id);
        }
    }

    // Some entries use raw ids instead of constants, e.g. TorvaSet(31145) or blocked.add(12345).
    for (const match of code.matchAll(/[(,]\s*(\d{3,6})\s*(?=[,)])/g)) {
        ids.add(Number.parseInt(match[1], 10));
    }

    if (unresolved.size > 0) {
        throw new Error(
            `${filter.file}: ${unresolved.size} ItemID constant(s) not found in RuneLite ItemID.java: ` +
            `${[...unresolved].join(", ")}. RuneLite may have renamed them; try a different --runelite-ref.`
        );
    }

    if (ids.size < filter.minIds) {
        throw new Error(
            `${filter.file}: only ${ids.size} item ids parsed (expected at least ${filter.minIds}). ` +
            "The file format probably changed; update extractFilterIds."
        );
    }

    return ids;
}

async function loadPluginFilters(options) {
    const plugin = await resolvePluginSource(options);
    const runeliteSha = await resolveRuneliteSha(options);

    const itemIdSource = await loadCached({
        cacheDir: options.cacheDir,
        key: `runelite/${runeliteSha}/ItemID.java`,
        url: `https://raw.githubusercontent.com/${RUNELITE_REPO}/${runeliteSha}/${RUNELITE_ITEM_ID_PATH}`,
        offline: options.offline,
        immutable: true
    });
    const constants = parseItemIdConstants(itemIdSource);

    const sets = {};
    for (const filter of PLUGIN_FILTERS) {
        const source = await loadCached({
            cacheDir: options.cacheDir,
            key: `plugin/${plugin.repo}/${plugin.ref}/${filter.file}`,
            url: `https://raw.githubusercontent.com/${plugin.repo}/${plugin.ref}/${PLUGIN_FILTERS_DIR}/${filter.file}`,
            offline: options.offline,
            immutable: plugin.pinned
        });
        sets[filter.key] = extractFilterIds(filter, source, constants);
    }

    return {
        plugin,
        runelite: { repo: RUNELITE_REPO, ref: options.runeliteRef, sha: runeliteSha, constants: constants.size },
        sets
    };
}

// ---------------------------------------------------------------------------
// Comparison
// ---------------------------------------------------------------------------

function normalizeName(name) {
    return String(name ?? "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}

function sortObjectProperties(value, priorityKeys = []) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return value;
    }

    const priorityLookup = new Map(priorityKeys.map((key, index) => [key, index]));
    const keys = Object.keys(value).sort((left, right) => {
        const leftPriority = priorityLookup.has(left) ? priorityLookup.get(left) : Number.MAX_SAFE_INTEGER;
        const rightPriority = priorityLookup.has(right) ? priorityLookup.get(right) : Number.MAX_SAFE_INTEGER;

        if (leftPriority !== rightPriority) {
            return leftPriority - rightPriority;
        }

        return left.localeCompare(right);
    });

    const sorted = {};
    for (const key of keys) {
        sorted[key] = value[key];
    }
    return sorted;
}

function byName(left, right) {
    return String(left.name ?? "").localeCompare(String(right.name ?? "")) || left.id - right.id;
}

function assertItemArray(data, label) {
    if (!Array.isArray(data)) {
        throw new Error(`${label} must be a JSON array`);
    }
}

function buildTrackerIndex(items) {
    const trackerById = new Map();
    const duplicates = [];
    const invalidEntries = [];

    for (let index = 0; index < items.length; index += 1) {
        const entry = items[index];

        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
            invalidEntries.push({ index, reason: "Entry is not an object" });
            continue;
        }

        if (!Number.isInteger(entry.id)) {
            invalidEntries.push({ index, reason: `Entry id is not an integer (${JSON.stringify(entry.id)})` });
            continue;
        }

        if (trackerById.has(entry.id)) {
            duplicates.push({
                id: entry.id,
                firstIndex: trackerById.get(entry.id).__index,
                duplicateIndex: index,
                name: entry.name ?? null
            });
            continue;
        }

        trackerById.set(entry.id, { ...entry, __index: index });
    }

    return { trackerById, duplicates, invalidEntries };
}

function buildMappingIndex(mappingItems) {
    const mappingById = new Map();
    const duplicates = [];
    const invalidEntries = [];

    for (let index = 0; index < mappingItems.length; index += 1) {
        const entry = mappingItems[index];

        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
            invalidEntries.push({ index, reason: "Entry is not an object" });
            continue;
        }

        if (!Number.isInteger(entry.id)) {
            invalidEntries.push({ index, reason: `Entry id is not an integer (${JSON.stringify(entry.id)})` });
            continue;
        }

        if (mappingById.has(entry.id)) {
            duplicates.push({
                id: entry.id,
                firstName: mappingById.get(entry.id).name ?? null,
                duplicateName: entry.name ?? null
            });
            continue;
        }

        mappingById.set(entry.id, entry);
    }

    return { mappingById, duplicates, invalidEntries };
}

/**
 * Rebuilds every item the plugin can roll under any config, mirroring
 * ChanceManPlugin.refreshTradeableItems and ItemsFilter.isBlocked.
 * The tracker must contain all of them: items behind a plugin setting (flatpacks, item sets,
 * F2P trade-only) are included and tagged with that setting, so the tracker can filter them later.
 * Only BlockedItems, which no setting can enable, is excluded.
 */
function buildPluginPool({ gameItems, mappingById, filters, freeToPlay }) {
    const { sets } = filters;
    const rollable = new Map();
    const blockedByPlugin = [];

    for (const [id, gameItem] of gameItems) {
        const isPoisonWeapon = sets.poisonWeapons.has(id);
        if (id >= PLUGIN_ITEM_ID_LIMIT || !(gameItem.geTradeable || isPoisonWeapon)) {
            continue;
        }

        const item = {
            id,
            name: mappingById.get(id)?.name ?? gameItem.name,
            members: gameItem.members,
            onWiki: mappingById.has(id),
            source: gameItem.geTradeable ? "ge-tradeable" : "poison-weapon"
        };

        if (sets.blocked.has(id)) {
            blockedByPlugin.push({ ...item, reason: "BlockedItems" });
            continue;
        }

        // An item can need several settings, e.g. a trimmed armour set in F2P needs both
        // enableItemSets and includeF2PTradeOnlyItems.
        const pluginSettings = [
            sets.flatpacks.has(id) && "enableFlatpacks",
            sets.itemSets.has(id) && "enableItemSets",
            freeToPlay && sets.f2pTradeOnly.has(id) && "includeF2PTradeOnlyItems"
        ].filter(Boolean);
        if (pluginSettings.length > 0) {
            item.pluginSettings = pluginSettings;
        }

        if (freeToPlay && item.members) {
            continue;
        }

        rollable.set(id, item);
    }

    return { rollable, blockedByPlugin };
}

function notInPoolReason(id, gameItems, blockedIds, freeToPlay) {
    const gameItem = gameItems.get(id);
    if (!gameItem) {
        return "Not in game data";
    }
    if (blockedIds.has(id)) {
        return "BlockedItems";
    }
    if (freeToPlay && gameItem.members) {
        return "Members item";
    }
    if (id >= PLUGIN_ITEM_ID_LIMIT) {
        return `Id above plugin loop limit (${PLUGIN_ITEM_ID_LIMIT})`;
    }
    return "Not GE-tradeable in game data";
}

function compareTrackerToPool({ label, itemsPath, trackerItems, gameItems, mappingById, filters, freeToPlay }) {
    const trackerIndex = buildTrackerIndex(trackerItems);
    const { trackerById } = trackerIndex;
    const pool = buildPluginPool({ gameItems, mappingById, filters, freeToPlay });
    const blockedIds = new Set(pool.blockedByPlugin.map((entry) => entry.id));

    const rollableItems = [...pool.rollable.values()];
    const missingInTracker = rollableItems
        .filter((entry) => !trackerById.has(entry.id) && !MANUAL_IGNORED_IDS.has(entry.id))
        .sort(byName);
    const manuallyIgnored = rollableItems
        .filter((entry) => !trackerById.has(entry.id) && MANUAL_IGNORED_IDS.has(entry.id))
        .sort(byName);

    const trackerEntries = [...trackerById.values()].map(({ __index, ...entry }) => entry);
    const trackerItemsBlockedByPlugin = trackerEntries
        .filter((entry) => blockedIds.has(entry.id))
        .map((entry) => ({ id: entry.id, name: entry.name ?? null }));
    const extraInTracker = trackerEntries
        .filter((entry) => !pool.rollable.has(entry.id) && !blockedIds.has(entry.id))
        .map((entry) => ({
            id: entry.id,
            name: entry.name ?? null,
            reason: notInPoolReason(entry.id, gameItems, blockedIds, freeToPlay)
        }));

    // On the wiki prices page but absent from both tracker and plugin. In the F2P view,
    // members items are left out since they are expected to be missing.
    const onWikiNotInTrackerOrPlugin = [...mappingById.values()]
        .filter((entry) => !trackerById.has(entry.id) && !pool.rollable.has(entry.id))
        .filter((entry) => !(freeToPlay && (gameItems.get(entry.id)?.members ?? entry.members)))
        .map((entry) => ({
            id: entry.id,
            name: entry.name ?? null,
            reason: notInPoolReason(entry.id, gameItems, blockedIds, freeToPlay)
        }))
        .sort(byName);

    const nameMismatches = trackerEntries
        .filter((entry) => mappingById.has(entry.id))
        .map((entry) => ({
            id: entry.id,
            trackerName: entry.name ?? null,
            wikiName: mappingById.get(entry.id).name ?? null
        }))
        .filter((entry) => normalizeName(entry.trackerName) !== normalizeName(entry.wikiName));

    return {
        label,
        trackerFile: path.resolve(itemsPath),
        freeToPlay,
        summary: {
            trackerItems: trackerItems.length,
            trackerUniqueIds: trackerById.size,
            pluginRollableItems: pool.rollable.size,
            behindPluginSetting: rollableItems.filter((entry) => entry.pluginSettings).length,
            notOnWikiYet: rollableItems.filter((entry) => !entry.onWiki).length,
            missingItems: missingInTracker.length,
            manuallyIgnored: manuallyIgnored.length,
            extraItems: extraInTracker.length,
            trackerItemsBlockedByPlugin: trackerItemsBlockedByPlugin.length,
            nameMismatches: nameMismatches.length,
            blockedByPlugin: pool.blockedByPlugin.length,
            onWikiNotInTrackerOrPlugin: onWikiNotInTrackerOrPlugin.length,
            duplicateTrackerIds: trackerIndex.duplicates.length,
            invalidTrackerEntries: trackerIndex.invalidEntries.length
        },
        missingInTracker,
        manuallyIgnored,
        extraInTracker,
        trackerItemsBlockedByPlugin,
        nameMismatches,
        onWikiNotInTrackerOrPlugin,
        blockedByPlugin: pool.blockedByPlugin.sort(byName),
        duplicateTrackerIds: trackerIndex.duplicates,
        invalidTrackerEntries: trackerIndex.invalidEntries
    };
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

function formatItem(entry) {
    return `${entry.id} | ${entry.name ?? "(no name)"}`;
}

function formatPoolItem(entry) {
    const notes = [
        entry.pluginSettings && `plugin setting: ${entry.pluginSettings.join(" + ")}`,
        entry.source === "poison-weapon" && "poison weapon, not GE-tradeable",
        !entry.onWiki && "not on wiki prices list yet"
    ].filter(Boolean);
    return notes.length > 0 ? `${formatItem(entry)} | ${notes.join(", ")}` : formatItem(entry);
}

function formatItemWithReason(entry) {
    return `${formatItem(entry)} | ${entry.reason}`;
}

function printSection(title, entries, previewLimit, formatter = formatItem) {
    console.log(`\n${title}: ${entries.length}`);

    if (entries.length === 0) {
        return;
    }

    const previewEntries = entries.slice(0, previewLimit);
    for (const entry of previewEntries) {
        console.log(`  - ${formatter(entry)}`);
    }

    if (entries.length > previewEntries.length) {
        console.log(`  ... ${entries.length - previewEntries.length} more`);
    }
}

function printComparison(comparison, previewLimit) {
    console.log(`\n=== ${comparison.label} (${comparison.trackerFile}) ===`);
    console.log(`Tracker items: ${comparison.summary.trackerItems}`);
    console.log(`Plugin rollable items (any config): ${comparison.summary.pluginRollableItems} ` +
        `(${comparison.summary.behindPluginSetting} behind a plugin setting, ` +
        `${comparison.summary.notOnWikiYet} not on the wiki prices list yet)`);

    printSection("Missing in tracker (plugin can roll, tracker lacks)", comparison.missingInTracker, previewLimit, formatPoolItem);
    printSection("Extra in tracker (plugin can never roll)", comparison.extraInTracker, previewLimit, formatItemWithReason);
    printSection("Tracker items blocked by plugin", comparison.trackerItemsBlockedByPlugin, previewLimit);
    printSection("Name mismatches", comparison.nameMismatches, previewLimit,
        (entry) => `${entry.id} | tracker="${entry.trackerName ?? ""}" | wiki="${entry.wikiName ?? ""}"`);
    printSection("Manually ignored", comparison.manuallyIgnored, previewLimit);
    printSection("On wiki prices page, not in tracker, not in plugin", comparison.onWikiNotInTrackerOrPlugin, previewLimit, formatItemWithReason);
    printSection("Duplicate tracker ids", comparison.duplicateTrackerIds, previewLimit,
        (entry) => `${entry.id} | first index ${entry.firstIndex} | duplicate index ${entry.duplicateIndex}`);
    printSection("Invalid tracker entries", comparison.invalidTrackerEntries, previewLimit,
        (entry) => `index ${entry.index} | ${entry.reason}`);
}

function hasIssues(comparison) {
    return comparison.missingInTracker.length > 0 ||
        comparison.extraInTracker.length > 0 ||
        comparison.trackerItemsBlockedByPlugin.length > 0 ||
        comparison.nameMismatches.length > 0 ||
        comparison.duplicateTrackerIds.length > 0 ||
        comparison.invalidTrackerEntries.length > 0;
}

async function writeJson(filePath, data) {
    const absolutePath = path.resolve(filePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    return absolutePath;
}

async function main() {
    const options = parseArgs(process.argv.slice(2));

    const [trackerItems, f2pTrackerItems, wikiMapping, game, filters] = await Promise.all([
        loadJsonFile(options.itemsPath),
        loadJsonFile(options.f2pItemsPath),
        fetchMapping(options.mappingUrl),
        loadGameItems(options),
        loadPluginFilters(options)
    ]);

    assertItemArray(trackerItems, `Tracker file ${options.itemsPath}`);
    assertItemArray(f2pTrackerItems, `Tracker file ${options.f2pItemsPath}`);
    assertItemArray(wikiMapping, `Wiki mapping response from ${options.mappingUrl}`);

    const mappingIndex = buildMappingIndex(wikiMapping);
    const generatedAt = new Date().toISOString();
    const shared = { gameItems: game.items, mappingById: mappingIndex.mappingById, filters };

    const members = compareTrackerToPool({
        ...shared,
        label: "Members",
        itemsPath: options.itemsPath,
        trackerItems,
        freeToPlay: false
    });
    const freeToPlay = compareTrackerToPool({
        ...shared,
        label: "Free-to-play",
        itemsPath: options.f2pItemsPath,
        trackerItems: f2pTrackerItems,
        freeToPlay: true
    });

    const filterCounts = Object.fromEntries(Object.entries(filters.sets).map(([key, ids]) => [key, ids.size]));
    const sources = {
        gameCache: {
            source: OPENRS2_BASE_URL,
            id: game.cache.id,
            timestamp: game.cache.timestamp,
            builds: game.cache.builds,
            items: game.items.size,
            geTradeableItems: game.geTradeableCount,
            maxItemId: game.maxItemId
        },
        wikiApi: options.mappingUrl,
        wikiMappingItems: wikiMapping.length,
        plugin: {
            repo: filters.plugin.repo,
            ref: filters.plugin.ref,
            pluginHubCommit: filters.plugin.hubCommit,
            matchesPluginHub: filters.plugin.ref === filters.plugin.hubCommit
        },
        runelite: {
            repo: filters.runelite.repo,
            ref: filters.runelite.ref,
            sha: filters.runelite.sha,
            itemIdConstants: filters.runelite.constants
        },
        pluginFilterCounts: filterCounts
    };

    console.log(`Checked tracker coverage on ${generatedAt}`);
    console.log(`Game cache: OpenRS2 #${game.cache.id}, build ${game.cache.builds.join("/") || "?"}, ` +
        `captured ${game.cache.timestamp} (${game.items.size} items, ${game.geTradeableCount} GE-tradeable)`);
    console.log(`Plugin: ${filters.plugin.repo}@${filters.plugin.ref.slice(0, 12)}` +
        (sources.plugin.matchesPluginHub ? " (Plugin Hub release)" : ` (Plugin Hub release is ${String(filters.plugin.hubCommit).slice(0, 12)})`));
    console.log(`RuneLite ItemID: ${filters.runelite.ref}@${filters.runelite.sha.slice(0, 12)} (${filters.runelite.constants} constants)`);
    console.log(`Plugin filters: ${Object.entries(filterCounts).map(([key, count]) => `${key}=${count}`).join(", ")}`);
    console.log(`Wiki prices list: ${wikiMapping.length} items (used for names and comparison only)`);

    if (game.maxItemId >= PLUGIN_ITEM_ID_LIMIT) {
        console.log(`\nWarning: the game now has item ids up to ${game.maxItemId}, but the plugin only scans ids below ` +
            `${PLUGIN_ITEM_ID_LIMIT}. Newer items can't be rolled until the plugin raises that limit.`);
    }

    if (mappingIndex.duplicates.length > 0 || mappingIndex.invalidEntries.length > 0) {
        console.log(`\nWiki mapping problems: ${mappingIndex.duplicates.length} duplicate ids, ${mappingIndex.invalidEntries.length} invalid entries`);
    }

    printComparison(members, options.previewLimit);
    printComparison(freeToPlay, options.previewLimit);

    const report = {
        generatedAt,
        sources,
        members,
        freeToPlay,
        duplicateWikiIds: mappingIndex.duplicates,
        invalidWikiEntries: mappingIndex.invalidEntries
    };

    console.log(`\nReport file: ${await writeJson(options.reportPath, report)}`);

    if (options.writeMissingPath) {
        const missing = members.missingInTracker.map((entry) => sortObjectProperties(entry, ["name"]));
        console.log(`Wrote missing items to ${await writeJson(options.writeMissingPath, missing)}`);
    }

    const issuesFound = hasIssues(members) ||
        hasIssues(freeToPlay) ||
        mappingIndex.duplicates.length > 0 ||
        mappingIndex.invalidEntries.length > 0;

    if (options.strict && issuesFound) {
        process.exit(1);
    }
}

main().catch((error) => {
    console.error("Item mapping coverage check failed:", error.message ?? error);
    process.exit(1);
});
