import { fileStore } from "../storage/fileStore.js";

const USEFUL_STORAGE_KEY = "constructionUsefulOnly";
const AVAILABLE_STORAGE_KEY = "constructionAvailableOnly";

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function normalizeCandidates(name) {
    const original = String(name || "").trim();
    const candidates = new Set([original]);

    if (original.endsWith("s")) {
        candidates.add(original.slice(0, -1));
    } else {
        candidates.add(`${original}s`);
    }

    const aliases = {
        "Planks": ["Plank"],
        "Oak planks": ["Oak plank"],
        "Teak planks": ["Teak plank"],
        "Mahogany planks": ["Mahogany plank"],
        "Bronze bars": ["Bronze bar"],
        "Iron bars": ["Iron bar"],
        "Steel bars": ["Steel bar"],
        "Mithril bars": ["Mithril bar"],
        "Adamantite bars": ["Adamantite bar"],
        "Runite bars": ["Runite bar"],
        "Lead bars": ["Lead bar"]
    };

    for (const alias of aliases[original] || []) {
        candidates.add(alias);
    }

    return [...candidates];
}

function buildItemNameMap() {
    const map = new Map();

    for (const item of fileStore.items || []) {
        const key = normalizeText(item?.name);
        if (!key) continue;

        if (!map.has(key)) {
            map.set(key, []);
        }

        map.get(key).push(item);
    }

    return map;
}

function findItemByName(name, itemNameMap) {
    for (const candidate of normalizeCandidates(name)) {
        const items = itemNameMap.get(normalizeText(candidate));
        if (items?.length) {
            return items[0];
        }
    }

    return null;
}

function itemIsAvailable(item, obtainedSet, rolledSet) {
    if (!item) return false;

    return (
        rolledSet.has(item.id) &&
        obtainedSet.has(item.id)
    );
}

function getPlayerSkillLevel(skill) {
    return Number(fileStore.player?.levels?.[skill] ?? 1);
}

function hasCompletedQuest(questName) {
    return Number(fileStore.player?.quests?.[questName] ?? 0) === 2;
}

function getQuestPoints() {
    const player = fileStore.player || {};
    return Number(
        player.questPoints ??
        player.quest_points ??
        player.questpoints ??
        player.quests?.questPoints ??
        player.quests?.quest_points ??
        0
    );
}

function isNailsRequirement(name) {
    return normalizeText(name) === "nails";
}

function hasAnyAvailableNails(obtainedSet, rolledSet, itemNameMap) {
    let foundNailItem = false;

    for (const items of itemNameMap.values()) {
        for (const item of items) {
            const itemName = normalizeText(item?.name);
            if (!itemName.endsWith("nails")) continue;

            foundNailItem = true;

            if (itemIsAvailable(item, obtainedSet, rolledSet)) {
                return true;
            }
        }
    }

    // If items.json contains no nail item at all, use the same
    // "unknown item is assumed available" rule as other materials.
    return !foundNailItem;
}

function requirementIsAvailable(
    requirement,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    if (!requirement) return true;

    if (isNailsRequirement(requirement)) {
        return hasAnyAvailableNails(
            obtainedSet,
            rolledSet,
            itemNameMap
        );
    }

    const item = findItemByName(requirement, itemNameMap);

    // Construction spreadsheet rule: an item absent from items.json is
    // assumed to be available.
    if (!item) return true;

    return itemIsAvailable(item, obtainedSet, rolledSet);
}

function getRequirementStatus(
    requirements,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    const resolved = [];
    const missing = [];

    for (const requirement of requirements || []) {
        const available = requirementIsAvailable(
            requirement.name,
            itemNameMap,
            obtainedSet,
            rolledSet
        );

        const entry = {
            ...requirement,
            available
        };

        resolved.push(entry);

        if (!available) {
            missing.push(entry);
        }
    }

    return {
        resolved,
        missing,
        allAvailable: missing.length === 0
    };
}

function parseRequirementValue(label, value) {
    if (value === null || value === undefined || String(value).trim() === "") {
        return [];
    }

    const text = String(value).trim();
    const normalizedLabel = String(label || "").toLowerCase();
    const results = [];

    if (normalizedLabel.includes("quest point")) {
        const points = Number(text);
        if (Number.isFinite(points)) {
            results.push({
                type: "questPoints",
                required: points,
                label: "Quest points"
            });
        }
        return results;
    }

    if (normalizedLabel.endsWith(" level")) {
    const numberMatch = text.match(/^\s*(\d+)/);

    if (numberMatch) {
        const skill = normalizedLabel
            .replace(/\s+level$/, "")
            .trim()
            .replace(/\b\w/g, (char) => char.toUpperCase());

        results.push({
            type: "skill",
            skill,
            required: Number(numberMatch[1]),
            label: `${skill} level`
        });
    }


        const plusQuest = text.match(/\+\s*(.+)$/);
        if (plusQuest) {
            results.push(...parseQuestList(plusQuest[1]));
        } else if (!numberMatch && text) {
            results.push(...parseQuestList(text));
        }

        return results;
    }

    if (
        normalizedLabel.includes("quest")
    ) {
        return parseQuestList(text);
    }

    return [];
}

function parseQuestList(text) {
    return String(text || "")
        .split(/\r?, /)
        .map((quest) => quest.trim())
        .filter(Boolean)
        .map((quest) => ({
            type: "quest",
            quest,
            label: "Quest"
        }));
}

function getAdditionalRequirementStatus(
    item,
    section,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    const label = section?.meta?.gLabel;
    const requirements = parseRequirementValue(
        label,
        item.requirement
    );

    const missing = [];

    for (const requirement of requirements) {
        if (requirement.type === "skill") {
            const current = getPlayerSkillLevel(requirement.skill);
            if (current < requirement.required) {
                missing.push({
                    ...requirement,
                    current
                });
            }
            continue;
        }

        if (requirement.type === "quest") {
            if (!hasCompletedQuest(requirement.quest)) {
                missing.push(requirement);
            }
            continue;
        }

        if (requirement.type === "questPoints") {
            const current = getQuestPoints();
            if (current < requirement.required) {
                missing.push({
                    ...requirement,
                    current
                });
            }
        }
    }

    return {
        requirements,
        missing,
        allAvailable: missing.length === 0
    };
}

function getMaterialStatus(
    materials,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    return getRequirementStatus(
        materials || [],
        itemNameMap,
        obtainedSet,
        rolledSet
    );
}

function getToolStatus(
    tools,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    return getRequirementStatus(
        tools || [],
        itemNameMap,
        obtainedSet,
        rolledSet
    );
}

function getBuildStatus(
    item,
    section,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    const materialStatus = getMaterialStatus(
        item.materials,
        itemNameMap,
        obtainedSet,
        rolledSet
    );

    const toolStatus = getToolStatus(
        item.tools,
        itemNameMap,
        obtainedSet,
        rolledSet
    );

    const constructionLevel = getPlayerSkillLevel("Construction");
    const missingLevels = constructionLevel < item.level
        ? [{
            skill: "Construction",
            required: item.level,
            current: constructionLevel
        }]
        : [];

    const additionalStatus = getAdditionalRequirementStatus(
        item,
        section,
        itemNameMap,
        obtainedSet,
        rolledSet
    );

    let state = "available";

    if (materialStatus.missing.length || toolStatus.missing.length) {
        state = "missing-materials";
    } else if (missingLevels.length) {
        state = "missing-levels";
    } else if (additionalStatus.missing.length) {
        state = "missing-rules";
    }

    return {
        state,
        materialStatus,
        toolStatus,
        missingLevels,
        additionalStatus
    };
}

function wikiUrl(name) {
    const slug = String(name || "")
        .trim()
        .replace(/\s+/g, "_");

    return `https://oldschool.runescape.wiki/w/${encodeURIComponent(slug)}`;
}

function wikiLink(name) {
    return `
        <a
            href="${escapeHtml(wikiUrl(name))}"
            target="_blank"
            rel="noopener noreferrer"
        >${escapeHtml(name)}</a>
    `;
}

function renderMaterials(materialStatus) {
    return `
        <div class="construction-materials">
            <div class="construction-materials-title">Materials</div>
            <div class="construction-material-list">
                ${materialStatus.resolved
                    .filter((material) => material.quantity !== 0 && material.quantity !== "0")
                    .map((material) => `
                    <span
                        class="construction-material ${material.available ? "construction-material--available" : "construction-material--missing"}"
                        title="${escapeHtml(
                            material.available
                                ? "Available"
                                : "Not yet rolled and obtained"
                        )}"
                    >
                        <span class="construction-material-indicator">
                            ${material.available ? "✓" : "✗"}
                        </span>
                        ${escapeHtml(material.quantity)} ${escapeHtml(material.name)}
                    </span>
                `).join("")}
            </div>
        </div>
    `;
}

function renderNotes(item, section) {
    if (!item.note) return "";

    const label = section?.meta?.fLabel;
    const prefix = label && !/^notes?$/i.test(label)
        ? `${label}: `
        : "";

    return `
        <div class="construction-note">
            <strong>${escapeHtml(prefix)}</strong>${escapeHtml(item.note)}
        </div>
    `;
}

function renderAdditionalRequirements(status) {
    if (!status.requirements.length) return "";

    return `
        <div class="construction-extra-requirements">
            <strong>${escapeHtml(status.requirements.map((r) => {
        if (r.type === "skill") {
            return `${r.skill} ${r.required}`;
        }
        if (r.type === "questPoints") {
            return `${r.required} quest points`;
        }
        return r.quest;
    }).join(", "))}</strong>
        </div>
    `;
}

function renderMissing(status) {
    const messages = [];

    if (status.materialStatus.missing.length) {
        messages.push(
            `Missing materials: ${status.materialStatus.missing.map((x) => escapeHtml(x.name)).join(", ")}`
        );
    }

    if (status.toolStatus.missing.length) {
        messages.push("Missing saw or hammer");
    }

    for (const entry of status.missingLevels) {
        messages.push(
            `Requires ${escapeHtml(entry.required)} Construction <span class="construction-current">(currently ${escapeHtml(entry.current)})</span>`
        );
    }

    for (const entry of status.additionalStatus.missing) {
        if (entry.type === "skill") {
            messages.push(
                `Requires ${escapeHtml(entry.required)} ${escapeHtml(entry.skill)} <span class="construction-current">(currently ${escapeHtml(entry.current)})</span>`
            );
        } else if (entry.type === "questPoints") {
            messages.push(
                `Requires ${escapeHtml(entry.required)} quest points <span class="construction-current">(currently ${escapeHtml(entry.current)})</span>`
            );
        } else if (entry.type === "quest") {
            messages.push(`Requires ${escapeHtml(entry.quest)}`);
        }
    }

    if (!messages.length) return "";

    const modifier = status.state === "missing-levels"
        ? "construction-missing--levels"
        : "construction-missing--red";

    return `
        <div class="construction-missing ${modifier}">
            ${messages.join("<br>")}
        </div>
    `;
}

function renderBuild(item, section, itemNameMap, obtainedSet, rolledSet) {
    const status = getBuildStatus(
        item,
        section,
        itemNameMap,
        obtainedSet,
        rolledSet
    );

    const statusText = status.state === "available"
        ? "Available"
        : status.state === "missing-levels"
            ? "Level required"
            : status.state === "missing-rules"
                ? "Requirement required"
                : "Missing materials";

    const upgradeLabel = item.upgrade
        ? `<span class="construction-upgrade">Upgrade</span>`
        : "";

    return `
        <article class="construction-hotspot construction-hotspot--${status.state}">
            <div class="construction-hotspot-header">
                <h3>${wikiLink(item.name)}</h3>
                ${upgradeLabel}
                <div class="construction-hotspot-labels">
                    <span class="construction-status">${statusText}</span>
                </div>
            </div>

            <div class="construction-requirements">
                <span>
                    <img src="/images/Construction_icon.png" alt="Construction level">
                    <strong>${escapeHtml(item.level)}</strong>
                </span>
            </div>

            ${renderNotes(item, section)}
            ${renderAdditionalRequirements(status.additionalStatus)}
            ${renderMaterials(status.materialStatus)}
            ${renderMissing(status)}
        </article>
    `;
}

function slugify(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function isUsefulOnlyEnabled() {
    if (typeof window === "undefined") return false;

    return window.localStorage.getItem(USEFUL_STORAGE_KEY) === "true";
}

function isAvailableOnlyEnabled() {
    if (typeof window === "undefined") return false;

    return window.localStorage.getItem(AVAILABLE_STORAGE_KEY) === "true";
}

function renderSubsection(
    section,
    sectionName,
    itemNameMap,
    obtainedSet,
    rolledSet,
    usefulOnly,
    availableOnly,
    roomName,
    index
) {
    const items = usefulOnly
        ? section.items.filter((item) => item.useful)
        : section.items;

    const visibleItems = availableOnly
        ? items.filter((item) => {
            const status = getBuildStatus(
                item,
                section,
                itemNameMap,
                obtainedSet,
                rolledSet
            );

            return status.state === "available";
        })
        : items;

    if (!visibleItems.length) return "";

    const sectionHasAvailableBuild = items.some((item) => {
        const status = getBuildStatus(
            item,
            section,
            itemNameMap,
            obtainedSet,
            rolledSet
        );

        return status.state === "available";
    });

    const id = `${slugify(roomName)}-${slugify(sectionName)}-${index}`;

    return `
        <details
            class="construction-subsection${sectionHasAvailableBuild ? " construction-subsection--available" : ""}"
            id="${escapeHtml(id)}"
        >
            <summary class="construction-subsection-header">
                <span>${escapeHtml(sectionName)}</span>
            </summary>
            <div class="construction-hotspots">
                ${visibleItems.map((item) => renderBuild(
                    item,
                    section,
                    itemNameMap,
                    obtainedSet,
                    rolledSet
                )).join("")}
            </div>
        </details>
    `;
}

function formatCost(cost) {
    const value = Number(cost);
    if (!Number.isFinite(value)) return escapeHtml(cost);
    return value.toLocaleString("en-US");
}

function renderRoom(
    room,
    roomName,
    itemNameMap,
    obtainedSet,
    rolledSet,
    usefulOnly,
    availableOnly,
    roomIndex
) {
    const visibleSections = Object.entries(room.sections || {}).filter(
        ([sectionName, section]) => {
            const items = usefulOnly
                ? section.items.filter((item) => item.useful)
                : section.items;

            if (!items.length) return false;

            if (availableOnly) {
                return items.some((item) => {
                    const status = getBuildStatus(
                        item,
                        section,
                        itemNameMap,
                        obtainedSet,
                        rolledSet
                    );

                    return status.state === "available";
                });
            }

            return true;
        }
    );

    if (!visibleSections.length) return "";

    const roomHasAvailableBuild = visibleSections.some(
        ([sectionName, section]) => {
            const items = usefulOnly
                ? section.items.filter((item) => item.useful)
                : section.items;

            return items.some((item) => {
                const status = getBuildStatus(
                    item,
                    section,
                    itemNameMap,
                    obtainedSet,
                    rolledSet
                );

                return status.state === "available";
            });
        }
    );

    const sections = visibleSections
        .map(([sectionName, section], index) => renderSubsection(
            section,
            sectionName,
            itemNameMap,
            obtainedSet,
            rolledSet,
            usefulOnly,
            availableOnly,
            roomName,
            index
        ))
        .filter(Boolean)
        .join("");

    if (!sections) return "";

    return `
        <details
            class="construction-room card${roomHasAvailableBuild ? " construction-room--available" : ""}"
            id="room-${roomIndex}"
        >
            <summary class="construction-room-header">
                <h2>
                    <img src="/images/Construction_icon.png" alt="Construction level">
                    ${escapeHtml(room.level)} | ${escapeHtml(roomName)} |
                    <img src="/images/Coins_10000.png" alt="Coins">
                    ${formatCost(room.cost)}
                </h2>
            </summary>
            <div class="construction-room-content">
                ${sections}
            </div>
        </details>
    `;
}

function getPageStyles() {
    return `
        <style>
            .construction-page {
                width: auto;
                max-width: 100%;
                margin: 0 1rem;
                box-sizing: border-box;
            }

            .construction-intro {
                margin-bottom: 1.5rem;
            }

            .construction-settings {
                margin-bottom: 1.5rem;
            }

            .construction-setting-label {
                display: inline-flex;
                align-items: center;
                gap: 0.5rem;
                cursor: pointer;
                user-select: none;
            }

            .construction-room {
                overflow: hidden;
                border: 3px solid var(--border-color-darker);
                border-radius: 6px;
                margin-bottom: 1.5rem;
            }

            .construction-room--available {
                border-color: #2e9b55;
            }

            .construction-subsection {
                margin: 0.75rem 1rem 0.75rem 1rem;
                overflow: hidden;
                border: 2px solid var(--border-color-darker);
                border-radius: 6px;
            }

            .construction-subsection--available {
                border-color: #2e9b55;
            }

            .construction-room-header,
            .construction-subsection-header {
                cursor: pointer;
                list-style: none;
            }

            .construction-room-header::-webkit-details-marker,
            .construction-subsection-header::-webkit-details-marker {
                display: none;
            }

            .construction-room-header::before,
            .construction-subsection-header::before {
                content: "▶";
                display: inline-block;
                margin-right: 0.65rem;
                font-size: 0.8em;
                transition: transform 0.15s ease;
                flex: 0 0 auto;
            }

            details[open] > .construction-room-header::before,
            details[open] > .construction-subsection-header::before {
                transform: rotate(90deg);
            }

            .construction-room-header {
                display: flex;
                align-items: center;
                padding: 1rem 1.25rem;
                border-bottom: 1px solid var(--border-color-darker);
            }

            .construction-room-header h2 {
                margin: 0;
                display: flex;
                align-items: center;
                gap: 0.35rem;
                line-height: 1.2;
            }

            .construction-subsection-header {
                display: flex;
                align-items: center;
                padding: 1rem 1rem;
                border-bottom: 1px solid var(--border-color-darker);
                background: var(--surface-1);
                font-weight: 700;
                line-height: 1.2;
            }

            .construction-subsection-header > span {
                display: flex;
                align-items: center;
            }


            .construction-hotspots {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                gap: 0.75rem;
                padding: 1rem;
            }

            .construction-hotspot {
                padding: 1rem;
                border: 2px solid;
                border-radius: 6px;
                background: var(--surface-1);
            }

            .construction-hotspot--available {
                border-color: #2e9b55;
            }

            .construction-hotspot--missing-levels {
                border-color: #9b65d6;
            }

            .construction-hotspot--missing-materials,
            .construction-hotspot--missing-rules {
                border-color: #c94a4a;
            }

            .construction-hotspot-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
            }

            .construction-hotspot-header h3 {
                margin: 0;
                font-size: 1.05rem;
            }

            .construction-hotspot-header h3 a {
                color: inherit;
            }

            .construction-hotspot-labels {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                flex-wrap: wrap;
                gap: 0.4rem;
                flex: 0 0 auto;
            }

            .construction-status,
            .construction-upgrade {
                padding: 0.25rem 0.5rem;
                border-radius: 999px;
                font-size: 0.8rem;
                font-weight: 700;
            }

            .construction-hotspot--available .construction-status {
                color: #2e9b55;
            }

            .construction-hotspot--missing-levels .construction-status {
                color: #9b65d6;
            }

            .construction-hotspot--missing-materials .construction-status,
            .construction-hotspot--missing-rules .construction-status {
                color: #c94a4a;
            }

            .construction-upgrade {
                color: #2e9b55;
                border: 1px solid #2e9b55;
            }

            .construction-requirements {
                display: flex;
                flex-wrap: wrap;
                gap: 1rem;
                margin-top: 0.75rem;
                font-size: 0.9rem;
            }

            .construction-note,
            .construction-extra-requirements {
                margin-top: 0.65rem;
                font-size: 0.9rem;
            }

            .construction-materials {
                margin-top: 1rem;
            }

            .construction-materials-title {
                margin-bottom: 0.4rem;
                font-weight: 700;
            }

            .construction-material-list {
                display: flex;
                flex-wrap: wrap;
                gap: 0.4rem;
            }

            .construction-material {
                display: inline-flex;
                align-items: center;
                gap: 0.3rem;
                padding: 0.25rem 0.5rem;
                border-radius: 6px;
                font-size: 0.82rem;
            }

            .construction-material--available {
                background: rgba(46, 155, 85, 0.14);
            }

            .construction-material--missing {
                background: rgba(201, 74, 74, 0.14);
            }

            .construction-material-indicator {
                font-weight: 800;
            }

            .construction-material--available .construction-material-indicator {
                color: #2e9b55;
            }

            .construction-material--missing .construction-material-indicator {
                color: #c94a4a;
            }

            .construction-missing {
                margin-top: 0.75rem;
                padding: 0.6rem;
                border-radius: 6px;
                font-size: 0.85rem;
            }

            .construction-missing--levels {
                background: rgba(155, 101, 214, 0.12);
            }

            .construction-missing--red {
                background: rgba(201, 74, 74, 0.12);
            }

            .construction-current {
                opacity: 0.75;
            }

            @media (max-width: 700px) {
                .construction-page {
                    margin-left: 1rem;
                    margin-right: 1rem;
                }

                .construction-hotspots {
                    grid-template-columns: 1fr;
                }

                .construction-hotspot-header {
                    align-items: flex-start;
                    flex-direction: column;
                }

                .construction-hotspot-labels {
                    justify-content: flex-start;
                }
            }
        </style>
    `;
}

export default async function ConstructionPage() {
    if (
        !fileStore.player ||
        !fileStore.obtained ||
        !fileStore.rolled
    ) {
        return `
            <h1>Construction</h1>
            <p>
                Please upload your files and player name on the Upload page first.
            </p>
        `;
    }

    await fileStore.ensureItemsLoaded();

    const roomsResponse = await fetch("/data/construction_rooms.json");

    if (!roomsResponse.ok) {
        throw new Error("Failed to load construction rooms");
    }

    const CONSTRUCTION_ROOMS = await roomsResponse.json();

    const itemNameMap = buildItemNameMap();
    const obtainedSet = new Set(fileStore.obtained || []);
    const rolledSet = new Set(fileStore.rolled || []);
    const usefulOnly = isUsefulOnlyEnabled();
    const availableOnly = isAvailableOnlyEnabled();

    const roomsHtml = Object.entries(CONSTRUCTION_ROOMS)
        .map(([roomName, room], index) => renderRoom(
            room,
            roomName,
            itemNameMap,
            obtainedSet,
            rolledSet,
            usefulOnly,
            availableOnly,
            index
        ))
        .filter(Boolean)
        .join("");

    return `
        ${getPageStyles()}

        <section class="construction-page">
            <header class="construction-intro">
                <h1>Construction</h1>
                <p>
                    Check which rooms and furniture builds you can currently construct with your Construction level, required materials, tools, and additional requirements.
                </p>
            </header>

            <div class="construction-settings">
                <label class="construction-setting-label">
                    <input
                        type="checkbox"
                        id="construction-useful-only"
                        ${usefulOnly ? "checked" : ""}
                        onchange="localStorage.setItem('constructionUsefulOnly', this.checked ? 'true' : 'false'); location.reload();"
                    >
                    Useful builds only
                </label>

                <label class="construction-setting-label">
                    <input
                        type="checkbox"
                        id="construction-available-only"
                        ${availableOnly ? "checked" : ""}
                        onchange="localStorage.setItem('constructionAvailableOnly', this.checked ? 'true' : 'false'); location.reload();"
                    >
                    Only show items I can build
                </label>
            </div>

            ${roomsHtml || `
                <p>
                    No Construction builds match the current filter.
                </p>
            `}
        </section>

    `;
}
