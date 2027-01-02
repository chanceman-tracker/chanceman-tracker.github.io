import { NPC_DATA } from "../../public/data/npcData.js";
import { isDropSlayerLocked, isItemHiddenByTag, isNpcBlockedByFilters, isNpcObtainable, isRuleObtainable, isSourceHiddenByFilters } from "../logic/itemVisibility.js";
import { parseDropRate } from "../logic/utils.js";
import { fileStore } from "../storage/fileStore.js";
import { isTelegrabSpawnObtainable } from "../logic/telegrab.js";

const SKILLING_DROP_SKILLS = new Set([
    "runecraft",
    "construction",
    "herblore",
    "magic",
    "agility",
    "thieving",
    "crafting",
    "fletching",
    "hunter",
    "mining",
    "smithing",
    "fishing",
    "cooking",
    "firemaking",
    "woodcutting",
    "farming",
    "sailing"
]);

const EXCLUDED_SKILLING_DROPS = new Set([
    "Commander Zilyana",
    "General Graardor",
    "K'ril Tsutsaroth",
    "Balfrug Kreeyath",
    "Bree",
    "Growler",
    "Sergeant Grimspike",
    "Sergeant Steelwill",
    "Sergeant Strongstack",
    "Starlight",
    "Tstanon Karlak",
    "Zakl'n Gritch",
    "Kree'arra",
    "Flight Kilisa",
    "Flockleader Geerin",
    "Wingman Skree"
]);

export default async function ItemPage() {
    const obtained = fileStore.obtained;
    const rolled = fileStore.rolled;

    if (!obtained || !rolled)
        return `<h1>Please upload your files on the Upload page first.</h1>`;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");

    if (!id) return `<h1>No item selected</h1>`;

    await fileStore.ensureItemsLoaded();
    const items = fileStore.items;
    const item = items.find(x => x.id == id);

    if (!item) return `<h1>Item not found</h1>`;
    if (isItemHiddenByTag(item)) return `<h1>Item not found</h1>`;

    const sourcesHtml = await renderSources(item, item.sources);
    const processableHtml = renderProcessable(item.processable, items);

        return `
            <h1>${item.name}</h1>

            <div class="item-header">
                <img src="/images/${item.image}" style="margin: 1rem" />
                <a href="https://oldschool.runescape.wiki/w/${item.name}" target="_blank">
                    <img src="/images/wiki.png" style="width: 32px" />
                </a>
            </div>

            <h2>Where to get it</h2>
        ${sourcesHtml}

        <h2>Processable into:</h2>
        ${processableHtml}
    `;
}


/* ===========================================================
   SOURCE SECTIONS
   =========================================================== */
async function renderSources(item, sources = {}) {
    const sections = ["drops", "other", "shops", "spawns"];

    const htmlParts = [];

    for (const section of sections) {
        htmlParts.push(`
            <div class="source-section">
                <h3>${capitalize(section)}</h3>
                ${await renderSourceTable(section, sources[section], item)}
            </div>
        `);
    }

    return htmlParts.join("");
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}


/* ===========================================================
   INDIVIDUAL TABLE RENDERING
   =========================================================== */
async function renderSourceTable(section, entries, item) {
    if (!entries || Object.keys(entries).length === 0)
        return `<p><em>No data.</em></p>`;

    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get("id"));

    // ---------------------------
    // DROPS TABLE
    // ---------------------------
    if (section === "drops") {
        const rows = [];

        for (const [name, data] of Object.entries(entries)) {
            const isDropBlockedBySlayer = fileStore.filters?.isSlayerLocked
                && isDropSlayerLocked(item, name, data);
            if (isNpcBlockedByFilters(name, fileStore)) {
                rows.push({
                    name,
                    data,
                    obtainable: false
                });
                continue;
            }
            const obtainable = !isDropBlockedBySlayer && await isNpcObtainable(name, fileStore);
            rows.push({
                name,
                data,
                obtainable
            });
        }

        rows.sort((a, b) => {
            // 1. Obtainable first
            if (a.obtainable !== b.obtainable) {
                return a.obtainable ? -1 : 1;
            }

            // 2. Droprate (better first)
            const rateA = parseDropRate(a.data.droprate);
            const rateB = parseDropRate(b.data.droprate);
            if (rateB !== rateA) {
                return rateB - rateA;
            }

            // 3. Alphabetical fallback
            return a.name.localeCompare(b.name);
        });

    const htmlRows = rows.map(({ name, data, obtainable }) => {
    const note = NPC_DATA[name]?.note;

    const noteHtml = note
        ? ` <span class="clue-step-info quest-info source-info"
            tabindex="0"
            aria-label="Source information"
            title="${escapeHtml(note)}">i</span>`
        : "";

            return `
                <tr>
                    <td class="item-drop-wiki-column">
                        <a href="${NPC_DATA[name]?.wiki || "#"}"
                        target="_blank"
                        rel="noreferrer">
                            <img src="/images/wiki.png" alt="Wiki"
                                style="width: 32px">
                        </a>
                    </td>
                    <td>
                        <a href="/npcs?npcSearch=${encodeURIComponent(name)}">
                            ${escapeHtml(name)}
                        </a>${renderSkillingIcons(name)}${noteHtml}
                    </td>
                    <td>${data.droprate}</td>
                    <td>${obtainable ? yes() : no()}</td>
                </tr>
            `;
        }).join("");

        return `
            <table class="osrs-table">
                <tr>
                    <th class="item-drop-wiki-column">Wiki</th>
                    <th>Source</th>
                    <th>Droprate</th>
                    <th>Obtainable?</th>
                </tr>
                ${htmlRows}
            </table>
        `;
    }


    // ---------------------------
    // OTHER TABLE
    // ---------------------------
    if (section === "other") {
        const rows = [];

        for (const [method, info] of Object.entries(entries)) {
            const { notes, rule } = info;

            const obtainable = isSourceHiddenByFilters(info, fileStore)
                ? false
                : await isRuleObtainable(rule, fileStore);

            rows.push(`
                <tr>
                    <td>${method}</td>
                    <td>${notes || ""}</td>
                    <td>${obtainable ? yes() : no()}</td>
                </tr>
            `);
        }

        return `
            <table class="osrs-table">
                <tr>
                    <th>How</th>
                    <th>Notes</th>
                    <th>Obtainable?</th>
                </tr>
                ${rows.join("")}
            </table>
        `;
    }


    // ---------------------------
    // SHOPS
    // ---------------------------
    if (section === "shops") {
        const rows = [];

        for (const [label, rule] of Object.entries(entries)) {
            let obtainable = false;

            if (fileStore.rolled.includes(id)) {
                // Rule is a string
                if (typeof rule === "string") {
                    obtainable = await isRuleObtainable(rule, fileStore);
                }
                // Rule is an object (e.g. any/all)
                else if (typeof rule === "object") {
                    obtainable = await isRuleObtainable(rule, fileStore);
                }
            }

            rows.push(`
                <tr>
                    <td>${formatRule(rule)}</td>
                    <td>${obtainable ? yes() : no()}</td>
                </tr>
            `);
        }

        return `
            <table class="osrs-table">
                <tr><th>Requirement</th><th>Obtainable?</th></tr>
                ${rows.join("")}
            </table>
        `;
    }


    // ---------------------------
    // SPAWNS
    // ---------------------------
    

    if (section === "spawns") {
        const rows = [];
        const rolledSet = new Set(
            (fileStore.rolled || []).map(Number)
        );

        for (const [label, rule] of Object.entries(entries)) {
            const isRolled = rolledSet.has(Number(item.id));

            const obtainable = isRolled ||
                await isTelegrabSpawnObtainable(rule, fileStore);

            rows.push(`
                <tr>
                    <td>${formatRule(rule)}</td>
                    <td>${obtainable ? yes() : no()}</td>
                </tr>
            `);
        }

        return `
            <table class="osrs-table">
                <tr><th>Requirement</th><th>Obtainable?</th></tr>
                ${rows.join("")}
            </table>
        `;
    }
}


/* ===========================================================
   PROCESSABLE SECTION
   =========================================================== */
function renderProcessable(processable = {}, allItems) {
    if (!processable || Object.keys(processable).length === 0)
        return `<p><em>Not processable.</em></p>`;

    return `
        <table class="osrs-table">
            <tr><th>Creates</th><th>Ingredients</th></tr>
            ${Object.entries(processable).map(([resultId, components]) => {
        const resultItem = allItems.find(x => x.id == resultId);
        const ingredientIds = components.split(",");

        const ingredients = ingredientIds.map(cid => {
            const ing = allItems.find(x => x.id == cid);
            return ing
                ? `<a onclick="navigate('/item?id=${cid}')">${ing.name}</a>`
                : cid;
        }).join(", ");

        return `
                    <tr>
                        <td><a onclick="navigate('/item?id=${resultId}')">${resultItem.name}</a></td>
                        <td>${ingredients}</td>
                    </tr>
                `;
    }).join("")}
        </table>
    `;
}


/* ===========================================================
   HELPERS
   =========================================================== */
function yes() {
    return `<span class="obtainable yes">✔</span>`;
}

function no() {
    return `<span class="obtainable no">✘</span>`;
}

function formatRule(rule) {
    if (!rule) return "";
    if (typeof rule === "string") return rule;

    if (rule.skill && rule.level != null)
        return `${rule.skill} level ${rule.level}`;

    if (rule.any)
        return "Any: " + rule.any.map(r => typeof r === "object" ? formatRule(r) : r).join(", ");

    if (rule.all)
        return "All: " + rule.all.map(r => typeof r === "object" ? formatRule(r) : r).join(", ");

    if (rule.has !== undefined)
        return `Has item ${rule.has}`;

    return JSON.stringify(rule);
}

function renderSkillingIcons(npcName) {
    if (EXCLUDED_SKILLING_DROPS.has(npcName)) return "";

    const skills = [
        ...new Set(
            (NPC_DATA[npcName]?.skill || [])
                .map(skill => skill.toLowerCase())
                .filter(skill => SKILLING_DROP_SKILLS.has(skill))
        )
    ];

    if (!skills.length) return "";

    return `
        <span class="skilling-drop-icons">
            ${skills.map((skill, index) => `
                ${index > 0 ? '<span class="skilling-drop-separator">/</span>' : ""}
                <img
                    src="/images/skills/${encodeURIComponent(skill)}.png"
                    alt="${escapeHtml(skill)}"
                    title="${escapeHtml(skill.charAt(0).toUpperCase() + skill.slice(1))}"
                    class="skilling-drop-icon"
                >
            `).join("")}
        </span>
    `;
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


