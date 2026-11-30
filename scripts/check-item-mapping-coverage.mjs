import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// Compares the tracker item lists against the items the Chance Man plugin can roll.
//
// The plugin builds its roll pool in-game from every GE-tradeable item in the client cache,
// plus poisonable weapon variants, minus its own filter lists. This script rebuilds that pool
// outside the game:
//   1. GE-tradeable items come from the OSRS Wiki prices mapping API.
//   2. The plugin's filter lists are read from the plugin source on GitHub, pinned to the commit
//      the RuneLite Plugin Hub currently ships.
//   3. The ItemID.NAME constants in those filters are resolved to numeric ids with RuneLite's
//      gameval ItemID.java.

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

// Plugin filter files, with a minimum id count used as a sanity check against broken parsing.
const PLUGIN_FILTERS = [
    { key: "blocked", file: "BlockedItems.java", minIds: 100 },
    { key: "flatpacks", file: "Flatpacks.java", minIds: 20 },
    { key: "itemSets", file: "ItemSets.java", minIds: 20 },
    { key: "f2pTradeOnly", file: "FreeToPlayBlockedItems.java", minIds: 20 },
    { key: "poisonWeapons", file: "PoisonWeapons.java", minIds: 50 }
];
const MIN_RUNELITE_ITEM_CONSTANTS = 10000;

// Tracker-specific exceptions: items the plugin can roll that the tracker deliberately leaves out.
// Anything the plugin itself blocks does not belong here; that comes from the plugin source.
const MANUAL_IGNORED_IDS = new Set([]);

function printUsage() {
    console.log(`Usage: node scripts/check-item-mapping-coverage.mjs [options]

Options:
  --items <path>           Path to tracker items JSON. Default: ${DEFAULT_ITEMS_PATH}
  --f2p-items <path>       Path to tracker F2P items JSON. Default: ${DEFAULT_F2P_ITEMS_PATH}
  --api <url>              Mapping endpoint URL. Default: ${DEFAULT_MAPPING_URL}
  --plugin-ref <ref>       Chance Man commit/branch to read filters from. Default: Plugin Hub commit
  --runelite-ref <ref>     RuneLite commit/branch for ItemID.java. Default: ${DEFAULT_RUNELITE_REF}
  --cache-dir <path>       Where downloaded plugin/RuneLite sources are cached. Default: ${DEFAULT_CACHE_DIR}
  --offline                Use cached plugin/RuneLite sources only (wiki mapping is still fetched)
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

            if (arg === "--limit") {
                const parsedLimit = Number.parseInt(value, 10);
                if (!Number.isInteger(parsedLimit) || parsedLimit < 0) {
                    throw new Error(`Invalid --limit value "${value}"`);
                }
                options.previewLimit = parsedLimit;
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

async function readCacheFile(cacheDir, key) {
    try {
        return await readFile(path.join(cacheDir, key), "utf8");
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
    await writeFile(filePath, content, "utf8");
}

/**
 * Returns the text at `url`, using the cache under `key`.
 * Immutable entries (content pinned to a commit sha) are only downloaded once.
 */
async function loadCachedText({ cacheDir, key, url, offline, immutable }) {
    const cached = await readCacheFile(cacheDir, key);

    if (offline) {
        if (cached === null) {
            throw new Error(`--offline was given but ${key} is not cached yet. Run once without --offline.`);
        }
        return cached;
    }

    if (immutable && cached !== null) {
        return cached;
    }

    const text = await (await fetchResponse(url)).text();
    await writeCacheFile(cacheDir, key, text);
    return text;
}

function parseGithubRepo(repositoryUrl) {
    const match = /github\.com[/:]([^/]+\/[^/.]+?)(?:\.git)?\/?$/.exec(repositoryUrl.trim());
    if (!match) {
        throw new Error(`Cannot read a GitHub repository from "${repositoryUrl}"`);
    }
    return match[1];
}

async function resolvePluginSource(options) {
    const hubEntry = await loadCachedText({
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
        const cachedSha = await readCacheFile(options.cacheDir, pointerKey);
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

/** Resolves every ItemID.NAME reference in a plugin filter file to a numeric id. */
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

    const itemIdSource = await loadCachedText({
        cacheDir: options.cacheDir,
        key: `runelite/${runeliteSha}/ItemID.java`,
        url: `https://raw.githubusercontent.com/${RUNELITE_REPO}/${runeliteSha}/${RUNELITE_ITEM_ID_PATH}`,
        offline: options.offline,
        immutable: true
    });
    const constants = parseItemIdConstants(itemIdSource);
    const constantNamesById = new Map();
    for (const [name, id] of constants) {
        if (!constantNamesById.has(id)) {
            constantNamesById.set(id, name);
        }
    }

    const sets = {};
    for (const filter of PLUGIN_FILTERS) {
        const source = await loadCachedText({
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
        sets,
        constantNamesById
    };
}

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
function buildPluginPool({ mappingById, filters, freeToPlay, trackerById }) {
    const { sets, constantNamesById } = filters;
    const rollable = new Map();
    const blockedByPlugin = [];
    const unknownMembership = [];

    const candidateIds = new Set([...mappingById.keys(), ...sets.poisonWeapons]);

    for (const id of candidateIds) {
        const wikiEntry = mappingById.get(id);
        const item = {
            id,
            name: wikiEntry?.name ?? trackerById.get(id)?.name ?? constantNamesById.get(id) ?? null,
            members: wikiEntry ? Boolean(wikiEntry.members) : null,
            source: wikiEntry ? "ge-tradeable" : "poison-weapon"
        };

        if (sets.blocked.has(id)) {
            blockedByPlugin.push({ ...item, reason: "BlockedItems" });
            continue;
        }

        if (sets.flatpacks.has(id)) {
            item.pluginSetting = "enableFlatpacks";
        } else if (sets.itemSets.has(id)) {
            item.pluginSetting = "enableItemSets";
        } else if (freeToPlay && sets.f2pTradeOnly.has(id)) {
            item.pluginSetting = "includeF2PTradeOnlyItems";
        }

        if (freeToPlay) {
            if (item.members === null) {
                unknownMembership.push(item);
                continue;
            }
            if (item.members) {
                continue;
            }
        }

        rollable.set(id, item);
    }

    return { rollable, blockedByPlugin, unknownMembership };
}

function compareTrackerToPool({ label, itemsPath, trackerItems, mappingById, filters, freeToPlay }) {
    const trackerIndex = buildTrackerIndex(trackerItems);
    const pool = buildPluginPool({ mappingById, filters, freeToPlay, trackerById: trackerIndex.trackerById });
    const blockedIds = new Set(pool.blockedByPlugin.map((entry) => entry.id));

    const rollableItems = [...pool.rollable.values()];
    const missingInTracker = rollableItems
        .filter((entry) => !trackerIndex.trackerById.has(entry.id) && !MANUAL_IGNORED_IDS.has(entry.id))
        .sort(byName);
    const manuallyIgnored = rollableItems
        .filter((entry) => !trackerIndex.trackerById.has(entry.id) && MANUAL_IGNORED_IDS.has(entry.id))
        .sort(byName);

    const trackerEntries = [...trackerIndex.trackerById.values()].map(({ __index, ...entry }) => entry);
    const trackerItemsBlockedByPlugin = trackerEntries
        .filter((entry) => blockedIds.has(entry.id))
        .map((entry) => ({ id: entry.id, name: entry.name ?? null }));
    // On the wiki prices page but deliberately absent from both: the plugin always blocks them.
    // In the F2P view, members items are left out since they are expected to be missing.
    const onWikiNotInTrackerOrPlugin = pool.blockedByPlugin
        .filter((entry) => !trackerIndex.trackerById.has(entry.id) && !(freeToPlay && entry.members))
        .sort(byName);
    const extraInTracker = trackerEntries
        .filter((entry) => !pool.rollable.has(entry.id) && !blockedIds.has(entry.id))
        .map((entry) => ({
            id: entry.id,
            name: entry.name ?? null,
            reason: !mappingById.has(entry.id)
                ? "Not GE-tradeable and not a poisonable weapon"
                : freeToPlay && mappingById.get(entry.id).members
                    ? "Members item in F2P list"
                    : "Not in plugin pool"
        }));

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
            trackerUniqueIds: trackerIndex.trackerById.size,
            pluginRollableItems: pool.rollable.size,
            missingItems: missingInTracker.length,
            manuallyIgnored: manuallyIgnored.length,
            extraItems: extraInTracker.length,
            trackerItemsBlockedByPlugin: trackerItemsBlockedByPlugin.length,
            nameMismatches: nameMismatches.length,
            blockedByPlugin: pool.blockedByPlugin.length,
            onWikiNotInTrackerOrPlugin: onWikiNotInTrackerOrPlugin.length,
            behindPluginSetting: rollableItems.filter((entry) => entry.pluginSetting).length,
            poisonWeaponsNotOnWiki: rollableItems.filter((entry) => entry.source === "poison-weapon").length,
            unknownMembership: pool.unknownMembership.length,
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
        unknownMembership: pool.unknownMembership.sort(byName),
        duplicateTrackerIds: trackerIndex.duplicates,
        invalidTrackerEntries: trackerIndex.invalidEntries
    };
}

function formatItem(entry) {
    return `${entry.id} | ${entry.name ?? "(no name)"}`;
}

function formatPoolItem(entry) {
    const notes = [entry.pluginSetting && `plugin setting: ${entry.pluginSetting}`, entry.source === "poison-weapon" && "poison weapon, not on wiki"]
        .filter(Boolean);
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
        `${comparison.summary.poisonWeaponsNotOnWiki} poison weapons not on the wiki list)`);

    printSection("Missing in tracker (plugin can roll, tracker lacks)", comparison.missingInTracker, previewLimit, formatPoolItem);
    printSection("Extra in tracker (plugin can never roll)", comparison.extraInTracker, previewLimit, formatItemWithReason);
    printSection("Tracker items blocked by plugin", comparison.trackerItemsBlockedByPlugin, previewLimit);
    printSection("Name mismatches", comparison.nameMismatches, previewLimit,
        (entry) => `${entry.id} | tracker="${entry.trackerName ?? ""}" | wiki="${entry.wikiName ?? ""}"`);
    printSection("Manually ignored", comparison.manuallyIgnored, previewLimit);
    printSection("On wiki prices page, not in tracker, not in plugin (blocked)", comparison.onWikiNotInTrackerOrPlugin, previewLimit);
    if (comparison.unknownMembership.length > 0) {
        printSection("Excluded: members flag unknown (not on wiki mapping)", comparison.unknownMembership, previewLimit);
    }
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

    const [trackerItems, f2pTrackerItems, wikiMapping, filters] = await Promise.all([
        loadJsonFile(options.itemsPath),
        loadJsonFile(options.f2pItemsPath),
        fetchMapping(options.mappingUrl),
        loadPluginFilters(options)
    ]);

    assertItemArray(trackerItems, `Tracker file ${options.itemsPath}`);
    assertItemArray(f2pTrackerItems, `Tracker file ${options.f2pItemsPath}`);
    assertItemArray(wikiMapping, `Wiki mapping response from ${options.mappingUrl}`);

    const mappingIndex = buildMappingIndex(wikiMapping);
    const generatedAt = new Date().toISOString();

    const members = compareTrackerToPool({
        label: "Members",
        itemsPath: options.itemsPath,
        trackerItems,
        mappingById: mappingIndex.mappingById,
        filters,
        freeToPlay: false
    });
    const freeToPlay = compareTrackerToPool({
        label: "Free-to-play",
        itemsPath: options.f2pItemsPath,
        trackerItems: f2pTrackerItems,
        mappingById: mappingIndex.mappingById,
        filters,
        freeToPlay: true
    });

    const filterCounts = Object.fromEntries(Object.entries(filters.sets).map(([key, ids]) => [key, ids.size]));
    const sources = {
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
    console.log(`Wiki API: ${options.mappingUrl} (${wikiMapping.length} GE-tradeable items)`);
    console.log(`Plugin: ${filters.plugin.repo}@${filters.plugin.ref.slice(0, 12)}` +
        (sources.plugin.matchesPluginHub ? " (Plugin Hub release)" : ` (Plugin Hub release is ${String(filters.plugin.hubCommit).slice(0, 12)})`));
    console.log(`RuneLite ItemID: ${filters.runelite.ref}@${filters.runelite.sha.slice(0, 12)} (${filters.runelite.constants} constants)`);
    console.log(`Plugin filters: ${Object.entries(filterCounts).map(([key, count]) => `${key}=${count}`).join(", ")}`);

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
