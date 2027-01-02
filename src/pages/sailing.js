import { fileStore } from "../storage/fileStore.js";

/*
 * Sailing page
 *
 * IMPORTANT:
 * - The first level in every table is Sailing.
 * - The second level is Construction.
 * - Material quantities are included in the definitions for reference,
 *   but availability is NOT quantity-based.
 * - An item is considered available only when its item ID exists in BOTH
 *   fileStore.rolled and fileStore.obtained.
 */

/*
 * Ocean hazards.
 *
 * The hazard state is deliberately independent of ship-building.
 *
 * Green:
 *   Required equipment is present and skill levels are met.
 *
 * Purple:
 *   Required equipment is present, but one or more skill levels are
 *   too low.
 *
 * Red:
 *   Required equipment is missing.
 *
 * If both equipment AND levels are missing, equipment takes precedence
 * and the hazard is red, because the player is missing an actual item.
 */

const EQUIPMENT_TIERS = {
    mast: [
        "Wooden mast and linen sails",
        "Oak mast and linen sails",
        "Teak mast and canvas sails",
        "Mahogany mast and canvas sails",
        "Camphor mast and canvas sails",
        "Ironwood mast and cotton sails",
        "Rosewood mast and cotton sails"
    ],

    helm: [
        "Bronze helm",
        "Iron helm",
        "Steel helm",
        "Mithril helm",
        "Adamant helm",
        "Rune helm",
        "Dragon helm"
    ],

    keel: [
        "Bronze keel",
        "Iron keel",
        "Steel keel",
        "Mithril keel",
        "Adamant keel",
        "Rune keel",
        "Dragon keel"
    ]
};

function getEquipmentBuildOptions(type, ships) {
    const sectionTitles = {
        mast: ["Mast and sails", "Mast"],
        helm: ["Helm"],
        keel: ["Keel"]
    };

    const titles = sectionTitles[type];

    if (!titles) {
        return [];
    }

    return ships.flatMap((ship) =>
        ship.sections
            .filter((section) => titles.includes(section.title))
            .flatMap((section) => section.items || [])
    );
}

function hasMinimumEquipment(
    requirement,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships
) {
    const tiers = EQUIPMENT_TIERS[requirement.type];

    if (!tiers) {
        return false;
    }

    const minimumIndex = tiers.indexOf(requirement.minimum);

    if (minimumIndex === -1) {
        return false;
    }

    const buildOptions = getEquipmentBuildOptions(
        requirement.type,
        ships
    );

    for (let i = minimumIndex; i < tiers.length; i++) {
        const item = buildOptions.find(
            (option) => option.name === tiers[i]
        );

        if (!item) continue;

        const status = getBuildStatus(
            item,
            itemNameMap,
            obtainedSet,
            rolledSet,
            ships
        );

        if (
            status.materialStatus.missing.length === 0 &&
            status.missingEquipment.length === 0 &&
            status.missingRules.length === 0 &&
            status.missingSkills.length === 0
        ) {
            return true;
        }
    }

    return false;
}

/*
 * Some of the material names in the Wiki tables are pluralized,
 * while items.json may use the singular form, or vice versa.
 *
 * We first try the exact name, then a normalized singular/plural form.
 */
function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function normalizeMaterialCandidates(name) {
    const original = String(name || "").trim();
    const candidates = new Set([original]);

    if (original.endsWith("s")) {
        candidates.add(original.slice(0, -1));
    } else {
        candidates.add(`${original}s`);
    }

    /*
     * Common Sailing table wording differences.
     */
    const aliases = {
        "Planks": ["Plank"],
        "Oak planks": ["Oak plank"],
        "Teak planks": ["Teak plank"],
        "Mahogany planks": ["Mahogany plank"],
        "Camphor planks": ["Camphor plank"],
        "Ironwood planks": ["Ironwood plank"],
        "Rosewood planks": ["Rosewood plank"],

        "Bronze bars": ["Bronze bar"],
        "Iron bars": ["Iron bar"],
        "Steel bars": ["Steel bar"],
        "Mithril bars": ["Mithril bar"],
        "Adamantite bars": ["Adamantite bar"],
        "Runite bars": ["Runite bar"],
        "Cupronickel bars": ["Cupronickel bar"],
        "Lead bars": ["Lead bar"],

        "Bronze nails": ["Bronze nails"],
        "Iron nails": ["Iron nails"],
        "Steel nails": ["Steel nails"],
        "Mithril nails": ["Mithril nails"],
        "Adamantite nails": ["Adamantite nails"],
        "Rune nails": ["Rune nails"],
        "Dragon nails": ["Dragon nails"],

        "Ropes": ["Rope"],
        "Ropes ": ["Rope"],
        "Ray barbs": ["Ray barb"],
        "Dragon sheets": ["Dragon sheet"],
        "Dragon metal sheet": ["Dragon metal sheet"],
        "Te salt": ["Te salt"],
        "Efh salt": ["Efh salt"],
        "Urt salt": ["Urt salt"]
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
    for (const candidate of normalizeMaterialCandidates(name)) {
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

function hasSailingItem(itemId, obtainedSet, rolledSet) {
    return (
        rolledSet.has(itemId) &&
        obtainedSet.has(itemId)
    );
}

function hasUsableAxe(obtainedSet, rolledSet) {
    const woodcuttingLevel = getPlayerSkillLevel("Woodcutting");

    const axes = [
        { id: 1351, level: 1 },   // Bronze axe
        { id: 1349, level: 1 },   // Iron axe
        { id: 1353, level: 6 },   // Steel axe
        { id: 1361, level: 11 },  // Black axe
        { id: 1355, level: 21 },  // Mithril axe
        { id: 1357, level: 31 },  // Adamant axe
        { id: 1359, level: 41 },  // Rune axe
        { id: 6739, level: 61 },  // Dragon axe
        { id: 20011, level: 61 }, // 3rd age axe
        { id: 13241, level: 61 }, // Infernal axe
        { id: 23862, level: 71 }  // Crystal axe
    ];

    return axes.any(
        (axe) =>
            woodcuttingLevel >= axe.level &&
            hasSailingItem(axe.id, obtainedSet, rolledSet)
    );
}

function canGoDivingSailing(obtainedSet, rolledSet) {
    return (
        hasCompletedQuest("Recipe for Disaster - Another Cook's Quest") &&
        hasSailingItem(6667, obtainedSet, rolledSet)
    );
}

function canCompletePryingTimesSailing(obtainedSet, rolledSet) {
    return (
        getPlayerSkillLevel("Smithing") >= 30 &&
        getPlayerSkillLevel("Sailing") >= 12 &&
        hasCompletedQuest("Pandemonium") &&
        hasCompletedQuest("The Knight's Sword") &&
        hasSailingItem(2347, obtainedSet, rolledSet) &&
        hasSailingItem(2325, obtainedSet, rolledSet) &&
        hasSailingItem(2353, obtainedSet, rolledSet)
    );
}

function canCompleteCurrentAffairsSailing(obtainedSet, rolledSet) {
    return (
        getPlayerSkillLevel("Sailing") >= 22 &&
        getPlayerSkillLevel("Fishing") >= 10 &&
        hasCompletedQuest("Pandemonium") &&
        hasSailingItem(973, obtainedSet, rolledSet)
    );
}

function canCompleteTroubledTortugansSailing(obtainedSet, rolledSet) {
    return (
        getPlayerSkillLevel("Slayer") >= 51 &&
        getPlayerSkillLevel("Construction") >= 48 &&
        getPlayerSkillLevel("Sailing") >= 45 &&
        getPlayerSkillLevel("Hunter") >= 45 &&
        getPlayerSkillLevel("Woodcutting") >= 40 &&
        getPlayerSkillLevel("Crafting") >= 34 &&
        hasCompletedQuest("Pandemonium") &&
        hasUsableAxe(obtainedSet, rolledSet) &&
        hasSailingItem(401, obtainedSet, rolledSet)
    );
}

const sailingRules = {
    canGoDiving: canGoDivingSailing,
    canCompletePryingTimes: canCompletePryingTimesSailing,
    canCompleteCurrentAffairs: canCompleteCurrentAffairsSailing,
    canCompleteTroubledTortugans: canCompleteTroubledTortugansSailing
};

function getMissingSkills(requirements) {
    const missing = [];

    for (const [skill, required] of Object.entries(requirements || {})) {
        const current = getPlayerSkillLevel(skill);

        if (current < required) {
            missing.push({
                skill,
                required,
                current
            });
        }
    }

    return missing;
}

function getMissingEquipmentRequirements(
    requirements,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships
) {
    const missing = [];

    for (const requirement of requirements || []) {
        let available = false;

        if (requirement?.type && requirement?.minimum) {
            available = hasMinimumEquipment(
                requirement,
                itemNameMap,
                obtainedSet,
                rolledSet,
                ships
            );
        } else if (requirement?.exact) {
            const item = findItemByName(
                requirement.exact,
                itemNameMap
            );

            available = itemIsAvailable(
                item,
                obtainedSet,
                rolledSet
            );
        }

        if (!available) {
            missing.push(requirement);
        }
    }

    return missing;
}

function getMaterialStatus(materials, itemNameMap, obtainedSet, rolledSet) {
    const resolved = [];
    const missing = [];

    for (const [name, quantity] of materials) {
        const item = findItemByName(name, itemNameMap);
        const available = itemIsAvailable(item, obtainedSet, rolledSet);

        const material = {
            name,
            quantity,
            item,
            available
        };

        resolved.push(material);

        if (!available) {
            missing.push(material);
        }
    }

    return {
        resolved,
        missing,
        allAvailable: missing.length === 0
    };
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function wikiLink(name, url) {
    if (!url) {
        return escapeHtml(name);
    }

    return `
        <a
            href="${escapeHtml(url)}"
            target="_blank"
            rel="noopener noreferrer"
        >${escapeHtml(name)}</a>
    `;
}

function renderSkillRequirements(item) {
    return `
        <div class="sailing-requirements">
            <span>
                Sailing:
                <strong>${escapeHtml(item.sailing)}</strong>
            </span>
            <span>
                Construction:
                <strong>${escapeHtml(item.construction)}</strong>
            </span>
        </div>
    `;
}

function renderMaterials(materialStatus) {
    return `
        <div class="sailing-materials">
            <div class="sailing-materials-title">Materials</div>
            <div class="sailing-material-list">
                ${materialStatus.resolved.map((material) => `
                    <span
                        class="sailing-material ${material.available ? "sailing-material--available" : "sailing-material--missing"}"
                        title="${
                            material.available
                                ? "Available"
                                : material.item
                                    ? "Not yet rolled and obtained"
                                    : "Item not found in items.json"
                        }"
                    >
                        <span class="sailing-material-indicator">
                            ${material.available ? "✓" : "✗"}
                        </span>
                        ${escapeHtml(material.quantity)} ${escapeHtml(material.name)}
                    </span>
                `).join("")}
            </div>
        </div>
    `;
}

function getBuildStatus(item, itemNameMap, obtainedSet, rolledSet, ships) {
    const materialStatus = getMaterialStatus(
        item.materials || [],
        itemNameMap,
        obtainedSet,
        rolledSet,
        ships
    );

    const missingSkills = getMissingSkills({
        Sailing: item.sailing,
        Construction: item.construction
    });

    const missingEquipment = getMissingEquipmentRequirements(
        item.requirements?.equipment,
        itemNameMap,
        obtainedSet,
        rolledSet,
        ships
    );

    const missingRules = [];

    for (const rule of item.requirements?.rulesAll || []) {
        const ruleFunction = sailingRules[rule];

        if (!ruleFunction) {
            console.warn(`Unknown Sailing requirement rule: ${rule}`);
            missingRules.push(rule);
            continue;
        }

        if (!ruleFunction(obtainedSet, rolledSet)) {
            missingRules.push(rule);
        }
    }

    let state = "available";

    if (materialStatus.missing.length) {
        state = "missing-materials";
    } else if (missingEquipment.length) {
        state = "missing-equipment";
    } else if (missingSkills.length) {
        state = "missing-levels";
    } else if (missingRules.length) {
        state = "missing-rules";
    }

    return {
        state,
        materialStatus,
        missingSkills,
        missingEquipment,
        missingRules
    };
}

function renderBuildRow(
    item,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships,
    extra = {}
) {
    const status = getBuildStatus(
        item,
        itemNameMap,
        obtainedSet,
        rolledSet,
        ships
    );

    const missingSkillText = status.missingSkills.length
        ? `
            <div class="sailing-missing sailing-missing--levels">
                ${status.missingSkills.map((entry) => `
                    Requires ${escapeHtml(entry.required)} ${escapeHtml(entry.skill)}
                    <span class="sailing-current">
                        (currently ${escapeHtml(entry.current)})
                    </span>
                `).join("<br>")}
            </div>
        `
        : "";

    const missingMaterialText = status.materialStatus.missing.length
        ? `
            <div class="sailing-missing sailing-missing--materials">
                Missing:
                ${status.materialStatus.missing
                    .map((material) => escapeHtml(material.name))
                    .join(", ")}
            </div>
        `
        : "";

    const missingEquipmentText = status.missingEquipment.length
    ? `
        <div class="sailing-missing sailing-missing--equipment">
            Requires:
            ${status.missingEquipment
                .map((requirement) =>
                    escapeHtml(
                        requirement.minimum
                            ? `${requirement.minimum} or better`
                            : requirement.exact
                    )
                )
                .join(", ")}
        </div>
    `
    : "";

    const missingRulesText = status.missingRules.length
        ? `
            <div class="sailing-missing sailing-missing--rules">
                Requires:
                ${status.missingRules
                    .map((rule) => escapeHtml(rule))
                    .join(", ")}
            </div>
        `
        : "";

    const crewHtml = extra.crew
        ? `
            <div class="sailing-extra">
                Crew:
                <strong>${escapeHtml(extra.crew)}</strong>
            </div>
        `
        : "";

    const xpHtml = Number.isFinite(Number(extra.xp))
        ? `
            <div class="sailing-extra">
                XP:
                <strong>${escapeHtml(extra.xp)}</strong>
            </div>
        `
        : "";

    return `
        <article class="sailing-option sailing-option--${status.state}">
            <div class="sailing-option-header">
                <h3>
                    ${wikiLink(item.name, item.wiki)}
                </h3>

                <span class="sailing-status">
                    ${
                        status.state === "available"
                            ? "Available"
                            : status.state === "missing-levels"
                                ? "Level required"
                                : status.state === "missing-equipment"
                                    ? "Boat equipment required"
                                    : status.state === "missing-rules"
                                        ? "Quest required"
                                        : "Missing materials"
                    }
                </span>
            </div>

            ${renderSkillRequirements(item)}

            ${crewHtml}
            ${xpHtml}

            ${renderMaterials(status.materialStatus)}

            ${missingSkillText}
            ${missingEquipmentText}
            ${missingRulesText}
            ${missingMaterialText}
        </article>
    `;
}

function renderSection(
    title,
    items,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships,
    boat = null
) {
    const filteredItems =
        boat && title === "Facilities"
            ? items.filter(
                (item) =>
                    Array.isArray(item.boat) &&
                    item.boat.includes(boat)
            )
            : items;

    const id = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    return `
        <details class="sailing-subsection" id="${escapeHtml(id)}">
            <summary class="sailing-subsection-header">
                <span>${escapeHtml(title)}</span>
            </summary>

            <div class="sailing-options">
                ${filteredItems.map((item) =>
                    renderBuildRow(
                        item,
                        itemNameMap,
                        obtainedSet,
                        rolledSet,
                        ships
                    )
                ).join("")}
            </div>
        </details>
    `;
}

function renderShipSection(
    title,
    sections,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships,
    id
) {
    return `
        <details class="sailing-ship-section card" id="${escapeHtml(id)}">
            <summary class="sailing-ship-header">
                <h2>${escapeHtml(title)}</h2>
            </summary>

            <div class="sailing-ship-content">
                ${sections.map((section) => {
                    return renderSection(
                        section.title,
                        section.items,
                        itemNameMap,
                        obtainedSet,
                        rolledSet,
                        ships,
                        title
                    );
                }).join("")}
            </div>
        </details>
    `;
}

function getHazardState(
    hazard,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships
) {
    const missingEquipment = [];

    for (const equipmentRequirement of hazard.equipment || []) {
        let equipmentAvailable = false;

        if (typeof equipmentRequirement === "string") {
            // Exact item requirement
            const item = findItemByName(
                equipmentRequirement,
                itemNameMap
            );

            equipmentAvailable = itemIsAvailable(
                item,
                obtainedSet,
                rolledSet
            );

        } else if (equipmentRequirement?.type && equipmentRequirement?.minimum) {
            // Tiered equipment requirement
            equipmentAvailable = hasMinimumEquipment(
                equipmentRequirement,
                itemNameMap,
                obtainedSet,
                rolledSet,
                ships
            );
        }

        if (!equipmentAvailable) {
            // whatever your existing code does when something is missing
            missingEquipment.push(
                typeof equipmentRequirement === "string"
                    ? equipmentRequirement
                    : `${equipmentRequirement.minimum} or better`
            );
        }
    }

    const missingSkills = getMissingSkills(hazard.skills || {});

    if (hazard.impossible) {
        return {
            state: "red",
            missingEquipment,
            missingSkills,
            reason: hazard.note || "There is no equipment that prevents this hazard."
        };
    }

    if (missingEquipment.length) {
        return {
            state: "red",
            missingEquipment,
            missingSkills,
            reason: null
        };
    }

    if (missingSkills.length) {
        return {
            state: "purple",
            missingEquipment,
            missingSkills,
            reason: null
        };
    }

    return {
        state: "green",
        missingEquipment: [],
        missingSkills: [],
        reason: null
    };
}

function renderHazard(
    hazard,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships
) {
    const result = getHazardState(
        hazard,
        itemNameMap,
        obtainedSet,
        rolledSet,
        ships
    );

    let detail = "";

    if (result.state === "green") {
        detail = `
            <div class="sailing-hazard-message sailing-hazard-message--green">
                Safe to enter.
            </div>
        `;
    }

    if (result.state === "purple") {
        detail = `
            <div class="sailing-hazard-message sailing-hazard-message--purple">
                Requires:
                ${result.missingSkills.map((entry) => `
                    ${escapeHtml(entry.required)} ${escapeHtml(entry.skill)}
                    <span class="sailing-current">
                        (currently ${escapeHtml(entry.current)})
                    </span>
                `).join(", ")}
            </div>
        `;
    }

    if (result.state === "red") {
        const equipmentText = result.missingEquipment.length
            ? `
                <div>
                    Missing:
                    ${result.missingEquipment
                        .map((entry) => escapeHtml(entry))
                        .join(", ")}
                </div>
            `
            : "";

        const skillText = result.missingSkills.length
            ? `
                <div>
                    Also requires:
                    ${result.missingSkills.map((entry) => `
                        ${escapeHtml(entry.required)} ${escapeHtml(entry.skill)}
                    `).join(", ")}
                </div>
            `
            : "";

        detail = `
            <div class="sailing-hazard-message sailing-hazard-message--red">
                ${equipmentText}
                ${skillText}
                ${
                    result.reason
                        ? `<div>${escapeHtml(result.reason)}</div>`
                        : ""
                }
            </div>
        `;
    }

    return `
        <article class="sailing-hazard sailing-hazard--${result.state}">
            <div class="sailing-hazard-header">
                <h3>
                    ${wikiLink(hazard.name, hazard.wiki)}
                </h3>

                <span class="sailing-hazard-status">
                    ${
                        result.state === "green"
                            ? "Safe"
                            : result.state === "purple"
                                ? "Higher level required"
                                : "Equipment required"
                    }
                </span>
            </div>

            <div class="sailing-hazard-details">
                            <div>
                <strong>Equipment:</strong>
                ${
                    hazard.equipment?.length
                        ? hazard.equipment.map((equipment) => {
                            if (typeof equipment === "string") {
                                return escapeHtml(equipment);
                            }

                            if (equipment?.type && equipment?.minimum) {
                                return escapeHtml(
                                    `${equipment.minimum} or better`
                                );
                            }

                            return "";
                        }).join(", ")
                        : "None"
                }
            </div>

                <div>
                    <strong>Skill requirements:</strong>
                    ${
                        Object.keys(hazard.skills || {}).length
                            ? Object.entries(hazard.skills)
                                .map(([skill, level]) =>
                                    `${escapeHtml(skill)} ${escapeHtml(level)}`
                                )
                                .join(", ")
                            : "None"
                    }
                </div>
            </div>

            ${detail}
        </article>
    `;
}

/*
 * Best boat visual representation
 *
 * Shows only the boat with the greatest number of currently available upgrades.
 *
 * Boat availability:
 * - Raft: always available
 * - Skiff: Sailing 15+
 * - Sloop: Sailing 50+
 *
 * For normal upgrade sections, if no upgrade is currently available, the first entry is shown as a fallback.
 *
 * Facilities, Flags, Trims and Braziers remain blank when nothing is currently available.
 */

const BEST_BOAT_FALLBACK_SECTIONS = new Set([
    "Hull",
    "Helm",
    "Mast and sails",
    "Keel"
]);

const BEST_BOAT_OPTIONAL_SECTIONS = new Set([
    "Facilities",
    "Flags",
    "Trims",
    "Braziers"
]);

function getAvailableBoatSections(
    ship,
    itemNameMap,
    obtainedSet,
    rolledSet,
    ships
) {
    return ship.sections.map((section) => {
        let items = section.items || [];

        // Facilities are already filtered by boat in renderSection().
        // Do the same here for the best-boat display.
        if (section.title === "Facilities") {
            items = items.filter(
                (item) =>
                    Array.isArray(item.boat) &&
                    item.boat.includes(ship.title)
            );
        }

        // Calculate the build status for every item.
        const itemsWithStatus = items.map((item) => ({
            ...item,
            buildStatus: getBuildStatus(
                item,
                itemNameMap,
                obtainedSet,
                rolledSet,
                ships
            )
        }));

        // An item qualifies if materials, equipment and rules
        // are satisfied. Skill levels do not prevent selection.
        const availableItems = itemsWithStatus.filter((item) => {
            const status = item.buildStatus;

            return (
                status.materialStatus.missing.length === 0 &&
                status.missingEquipment.length === 0 &&
                status.missingRules.length === 0
            );
        });

        return {
            ...section,
            items: itemsWithStatus,
            availableItems
        };
    });
}

function getBestBoatForPlayer(
    ships,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    const sailingLevel = getPlayerSkillLevel("Sailing");

    const eligibleShips = ships.filter((ship) => {
        if (ship.title === "Raft") {
            return true;
        }

        if (ship.title === "Skiff") {
            return sailingLevel >= 15;
        }

        if (ship.title === "Sloop") {
            return sailingLevel >= 50;
        }

        return false;
    });

    let bestShip = null;
    let bestAvailableCount = -1;

    for (const ship of eligibleShips) {
        const sections = getAvailableBoatSections(
            ship,
            itemNameMap,
            obtainedSet,
            rolledSet,
            ships
        );

        const availableCount = sections.reduce(
            (total, section) =>
                total + section.availableItems.length,
            0
        );

        /*
         * If two boats have the same number of available upgrades,
         * prefer the larger boat.
         *
         * Raft < Skiff < Sloop
         */
        const boatRank = {
            Raft: 1,
            Skiff: 2,
            Sloop: 3
        }[ship.title] || 0;

        const bestBoatRank = bestShip
            ? ({
                Raft: 1,
                Skiff: 2,
                Sloop: 3
            }[bestShip.title] || 0)
            : 0;

        if (
            availableCount > bestAvailableCount ||
            (
                availableCount === bestAvailableCount &&
                boatRank > bestBoatRank
            )
        ) {
            bestShip = {
                ...ship,
                sections
            };

            bestAvailableCount = availableCount;
        }
    }

    return bestShip;
}

function getBestUpgradeForSection(section) {
    /*
     * For Hull, Helm, Mast and sails, and Keel:
     *
     * 1. Use the highest upgrade for which all items,
     *    equipment and rules are satisfied.
     * 2. Skill requirements do not prevent selection.
     * 3. If nothing qualifies, use the first entry.
     */
    if (section.availableItems.length) {
        return section.availableItems[
            section.availableItems.length - 1
        ];
    }

    if (
        BEST_BOAT_FALLBACK_SECTIONS.has(section.title) &&
        section.items.length
    ) {
        return section.items[0];
    }

    return null;
}

function getBestBoatMissingLevelText(item) {
    const status = item.buildStatus;

    // Only show level requirements when all other requirements are satisfied.
    if (
        !status ||
        status.materialStatus.missing.length ||
        status.missingEquipment.length ||
        status.missingRules.length ||
        !status.missingSkills.length
    ) {
        return "";
    }

    const missingLevels = [];

    const sailingRequired = Number(item.sailing) || 0;
    const constructionRequired = Number(item.construction) || 0;

    if (
        sailingRequired > 0 &&
        getPlayerSkillLevel("Sailing") < sailingRequired
    ) {
        missingLevels.push(`${sailingRequired} Sailing required`);
    }

    if (
        constructionRequired > 0 &&
        getPlayerSkillLevel("Construction") < constructionRequired
    ) {
        missingLevels.push(`${constructionRequired} Construction required`);
    }

    return missingLevels;
}

function renderBestBoatUpgradeCell(section) {
    /*
     * Facilities, Flags, Trims and Braziers:
     * Show every item for which all item requirements are met.
     * Skill requirements are ignored for selection.
     */
    if (BEST_BOAT_OPTIONAL_SECTIONS.has(section.title)) {
        if (!section.availableItems.length) {
            return `
                <td class="sailing-best-boat-cell">
                    <div class="sailing-best-boat-none">
                        None
                    </div>
                </td>
            `;
        }

        return `
            <td class="sailing-best-boat-cell">
                <div class="sailing-best-boat-upgrade-list">
                    ${section.availableItems.map((item) => `
                        <div class="sailing-best-boat-upgrade-entry">
                            <div class="sailing-best-boat-upgrade-name">
                                ${escapeHtml(item.name)}
                            </div>

                            ${(() => {
                                const levels = getBestBoatMissingLevelText(item);

                                return levels.length
                                    ? `<div class="sailing-best-boat-missing-level">
                                        ${levels.map(level => `<div>${escapeHtml(level)}</div>`).join("")}
                                    </div>`
                                    : "";
                            })()}
                        </div>
                    `).join("")}
                </div>
            </td>
        `;
    }

    /*
     * Hull, Helm, Mast and sails, and Keel:
     * Show the best qualifying upgrade.
     * If none qualify, show the first/base entry.
     */
    const item = getBestUpgradeForSection(section);

    if (!item) {
        return `
            <td class="sailing-best-boat-cell">
                <div class="sailing-best-boat-none">
                    None
                </div>
            </td>
        `;
    }

    /*
     * The first item in these sections is ALWAYS considered the base option.
     */
    const baseItem = section.items[0];
    const isBaseOption = item === baseItem;

    // Only display the missing-level warning when all other
    // requirements for this item are satisfied.
    const status = item.buildStatus;

    const missingLevelText = getBestBoatMissingLevelText(item);

    return `
        <td class="sailing-best-boat-cell">
            <div class="sailing-best-boat-upgrade">
                <div class="sailing-best-boat-upgrade-name">
                    ${escapeHtml(item.name)}
                </div>

                ${isBaseOption ? `
                    <div class="sailing-best-boat-upgrade-status sailing-best-boat-upgrade-status--fallback">
                        Base option
                    </div>
                ` : ""}

                ${missingLevelText.length
                    ? `
                        <div class="sailing-best-boat-missing-level">
                            ${missingLevelText.map(level => `
                                <div>${escapeHtml(level)}</div>
                            `).join("")}
                        </div>
                    `
                    : ""
                }
            </div>
        </td>
    `;
}

function renderBestBoatVisual(
    ships,
    itemNameMap,
    obtainedSet,
    rolledSet
) {
    const bestBoat = getBestBoatForPlayer(
        ships,
        itemNameMap,
        obtainedSet,
        rolledSet
    );

    if (!bestBoat) {
        return "";
    }

    const sections = bestBoat.sections;

    return `
        <section class="sailing-best-boat card">
            <div class="sailing-best-boat-header">
                <h2>
                    Best boat: ${escapeHtml(bestBoat.title)}
                </h2>

                <div class="sailing-best-boat-image-wrapper">
                    <img
                        src="/images/sailing/${encodeURIComponent(bestBoat.title)}.png"
                        alt="${escapeHtml(bestBoat.title)}"
                        class="sailing-best-boat-image"
                    >
                </div>
            </div>

            <div class="sailing-best-boat-upgrades-title">
                Available upgrades
            </div>

            <div class="sailing-best-boat-table-wrapper">
                <table class="sailing-best-boat-table">
                    <thead>
                        <tr>
                            ${sections.map((section) => `
                                <th scope="col">
                                    ${escapeHtml(section.title)}
                                </th>
                            `).join("")}
                        </tr>
                    </thead>

                    <tbody>
                        <tr>
                            ${sections.map((section) =>
                                renderBestBoatUpgradeCell(section)
                            ).join("")}
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    `;
}

function getPageStyles() {
    return `
        <style>
            /* =========================================================
            Sailing page
            ========================================================= */

            .sailing-page {
                width: auto;
                max-width: 100%;
                margin: 0 1rem;
                box-sizing: border-box;
            }

            .sailing-intro {
                margin-bottom: 1.5rem;
            }

            .sailing-lockout {
                max-width: 800px;
                margin: 2rem auto;
                padding: 2rem;
                border: 3px solid var(--border-color-darker);
                border-radius: 6px;
                text-align: center;
            }

            .sailing-lockout-message {
                font-size: 1.2rem;
                font-style: italic;
            }

            /* =========================================================
            Shared section styling
            ========================================================= */

            .sailing-best-boat,
            .sailing-ship-section,
            .sailing-hazards-section {
                overflow: hidden;
                border: 3px solid var(--border-color-darker);
                border-radius: 6px;
            }

            .sailing-best-boat,
            .sailing-ship-section {
                margin-bottom: 1.5rem;
            }

            .sailing-hazards-section {
                margin: 1.5rem 0;
            }

            /* =========================================================
            Collapsible section headers
            ========================================================= */

            .sailing-section-header,
            .sailing-ship-header,
            .sailing-subsection-header {
                cursor: pointer;
                list-style: none;
            }

            .sailing-section-header::-webkit-details-marker,
            .sailing-ship-header::-webkit-details-marker,
            .sailing-subsection-header::-webkit-details-marker {
                display: none;
            }

            .sailing-section-header::before,
            .sailing-ship-header::before,
            .sailing-subsection-header::before {
                content: "▶";
                display: inline-block;
                margin-right: 0.65rem;
                font-size: 0.8em;
                transition: transform 0.15s ease;
            }

            details[open] > .sailing-section-header::before,
            details[open] > .sailing-ship-header::before,
            details[open] > .sailing-subsection-header::before {
                transform: rotate(90deg);
            }

            /* =========================================================
            Main section headers
            ========================================================= */

            .sailing-section-header,
            .sailing-ship-header {
                display: flex;
                align-items: center;
                padding: 1rem 1.25rem;
            }

            .sailing-section-header {
                border-bottom: 1px solid var(--border-color-darker);
            }

            .sailing-section-header h2,
            .sailing-ship-header h2 {
                margin: 0;
            }

            .sailing-ship-content,
            .sailing-hazards-content {
                padding: 0 1rem 1rem;
            }

            /* =========================================================
            Ship subsections
            ========================================================= */

            .sailing-subsection {
                margin-top: 0.75rem;
                overflow: hidden;
                border: 1px solid var(--border-color-darker);
                border-radius: 6px;
            }

            .sailing-subsection-header {
                display: flex;
                align-items: center;
                padding: 0.8rem 1rem;
                border-bottom: 1px solid var(--border-color-darker);
                background: var(--surface-1);
                font-weight: 700;
            }

            /* =========================================================
            Ship upgrade options
            ========================================================= */

            .sailing-options {
                display: grid;
                grid-template-columns: repeat(
                    auto-fit,
                    minmax(300px, 1fr)
                );
                gap: 0.75rem;
                padding: 1rem;
            }

            .sailing-option {
                padding: 1rem;
                border: 2px solid var(--border-color-darker);
                border-radius: 6px;
                background: var(--surface-1);
            }

            .sailing-option--available {
                border-color: #2e9b55;
            }

            .sailing-option--missing-levels {
                border-color: #9b65d6;
            }

            .sailing-option--missing-materials,
            .sailing-option--missing-rules,
            .sailing-option--missing-equipment {
                border-color: #c94a4a;
            }

            /* =========================================================
            Upgrade / hazard headers
            ========================================================= */

            .sailing-option-header,
            .sailing-hazard-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
            }

            .sailing-option-header h3,
            .sailing-hazard-header h3 {
                margin: 0;
                font-size: 1.05rem;
            }

            .sailing-option-header h3 a,
            .sailing-hazard-header h3 a {
                color: inherit;
            }

            .sailing-status,
            .sailing-hazard-status {
                flex: 0 0 auto;
                padding: 0.25rem 0.5rem;
                border-radius: 999px;
                font-size: 0.8rem;
                font-weight: 700;
            }

            .sailing-option--available .sailing-status {
                color: #2e9b55;
            }

            .sailing-option--missing-levels .sailing-status {
                color: #9b65d6;
            }

            .sailing-option--missing-materials .sailing-status,
            .sailing-option--missing-rules .sailing-status,
            .sailing-option--missing-equipment .sailing-status {
                color: #c94a4a;
            }

            /* =========================================================
            Requirements and materials
            ========================================================= */

            .sailing-requirements {
                display: flex;
                flex-wrap: wrap;
                gap: 1rem;
                margin-top: 0.75rem;
                font-size: 0.9rem;
            }

            .sailing-extra {
                margin-top: 0.5rem;
                font-size: 0.9rem;
            }

            .sailing-materials {
                margin-top: 1rem;
            }

            .sailing-materials-title {
                margin-bottom: 0.4rem;
                font-weight: 700;
            }

            .sailing-material-list {
                display: flex;
                flex-wrap: wrap;
                gap: 0.4rem;
            }

            .sailing-material {
                display: inline-flex;
                align-items: center;
                gap: 0.3rem;
                padding: 0.25rem 0.5rem;
                border-radius: 6px;
                font-size: 0.82rem;
            }

            .sailing-material--available {
                background: rgba(46, 155, 85, 0.14);
            }

            .sailing-material--missing {
                background: rgba(201, 74, 74, 0.14);
            }

            .sailing-material-indicator {
                font-weight: 800;
            }

            .sailing-material--available .sailing-material-indicator {
                color: #2e9b55;
            }

            .sailing-material--missing .sailing-material-indicator {
                color: #c94a4a;
            }

            .sailing-missing {
                margin-top: 0.75rem;
                padding: 0.6rem;
                border-radius: 6px;
                font-size: 0.85rem;
            }

            .sailing-missing--levels {
                background: rgba(155, 101, 214, 0.12);
            }

            .sailing-missing--materials {
                background: rgba(201, 74, 74, 0.12);
            }

            .sailing-current {
                opacity: 0.75;
            }

            /* =========================================================
            Best boat
            ========================================================= */

            .sailing-best-boat {
                padding: 1.25rem;
            }

            .sailing-best-boat-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 1.5rem;
                margin-bottom: 1rem;
            }

            .sailing-best-boat-header h2 {
                margin: 0;
            }

            .sailing-best-boat-image-wrapper {
                display: flex;
                flex: 0 0 auto;
                align-items: center;
                justify-content: center;
            }

            .sailing-best-boat-image {
                display: block;
                width: auto;
                max-width: 180px;
                max-height: 140px;
                object-fit: contain;
            }

            .sailing-best-boat-upgrades-title {
                margin-bottom: 0.75rem;
                font-size: 1.1rem;
                font-weight: 700;
            }

            .sailing-best-boat-table-wrapper {
                width: 100%;
                overflow-x: auto;
            }

            .sailing-best-boat-table {
                width: 100%;
                border-collapse: separate;
                border-spacing: 0;
                table-layout: fixed;
                border: 1px solid var(--border-color-darker);
                border-radius: 6px;
                overflow: hidden;
            }

            .sailing-best-boat-table th {
                padding: 0.65rem;
                border-bottom: 1px solid var(--border-color-darker);
                background: var(--surface-2);
                text-align: center;
                font-weight: 700;
            }

            .sailing-best-boat-table th:not(:last-child),
            .sailing-best-boat-table td:not(:last-child) {
                border-right: 1px solid var(--border-color-darker);
            }

            .sailing-best-boat-cell {
                padding: 0.75rem;
                vertical-align: top;
                text-align: center;
            }

            .sailing-best-boat-upgrade,
            .sailing-best-boat-upgrade-list {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 0.4rem;
            }

            .sailing-best-boat-upgrade {
                min-height: 60px;
                justify-content: center;
            }

            .sailing-best-boat-upgrade-name {
                font-weight: 600;
                line-height: 1.25;
            }

            .sailing-best-boat-none {
                opacity: 0.6;
                font-style: italic;
            }

            .sailing-best-boat-upgrade-status {
                font-size: 0.75rem;
                font-weight: 700;
                opacity: 0.6;
            }

            /* =========================================================
            Ocean hazards
            ========================================================= */

            .sailing-hazards-intro {
                margin-bottom: 1rem;
            }

            .sailing-hazards {
                display: grid;
                gap: 0.75rem;
            }

            .sailing-hazard {
                padding: 1rem;
                border: 3px solid;
                border-radius: 6px;
            }

            .sailing-hazard--green {
                border-color: #2e9b55;
                background: rgba(46, 155, 85, 0.08);
            }

            .sailing-hazard--purple {
                border-color: #9b65d6;
                background: rgba(155, 101, 214, 0.08);
            }

            .sailing-hazard--red {
                border-color: #c94a4a;
                background: rgba(201, 74, 74, 0.08);
            }

            .sailing-hazard-details {
                display: grid;
                grid-template-columns: repeat(
                    auto-fit,
                    minmax(260px, 1fr)
                );
                gap: 0.5rem 1.5rem;
                margin-top: 0.75rem;
                font-size: 0.9rem;
            }

            .sailing-hazard-message {
                margin-top: 0.75rem;
                padding: 0.6rem;
                border-radius: 6px;
                font-weight: 600;
            }

            .sailing-hazard-message--green {
                background: rgba(46, 155, 85, 0.15);
                color: #2e9b55;
            }

            .sailing-hazard-message--purple {
                background: rgba(155, 101, 214, 0.15);
                color: #9b65d6;
            }

            .sailing-hazard-message--red {
                background: rgba(201, 74, 74, 0.15);
                color: #c94a4a;
            }

            /* =========================================================
            Mobile
            ========================================================= */

            @media (max-width: 700px) {
                .sailing-page {
                    margin-left: 1rem;
                    margin-right: 1rem;
                }

                .sailing-best-boat-header {
                    align-items: flex-start;
                    flex-direction: column;
                }

                .sailing-best-boat-image-wrapper {
                    width: 100%;
                }

                .sailing-best-boat-table {
                    min-width: 700px;
                }

                .sailing-option-header,
                .sailing-hazard-header {
                    align-items: flex-start;
                    flex-direction: column;
                }

                .sailing-options {
                    grid-template-columns: 1fr;
                }
            }

            .sailing-best-boat-missing-level {
                display: block;
                margin-top: 0.3rem;
                padding: 0.15rem 0.45rem;
                border-radius: 4px;
                background: rgba(220, 170, 60, 0.15);
                color: #d6a83c;
                font-size: 0.75rem;
                font-weight: 600;
            }

        .sailing-best-boat-upgrade-entry {
            margin-bottom: 0.4rem;
        }

        .sailing-best-boat-upgrade-entry:last-child {
            margin-bottom: 0;
        }
        </style>
    `;
}

export default async function SailingPage() {
    if (
        !fileStore.player ||
        !fileStore.obtained ||
        !fileStore.rolled
    ) {
        return `
            <h1>Sailing</h1>
            <p>
                Please upload your files and player name on the Upload page first.
            </p>
        `;
    }

    await fileStore.ensureItemsLoaded();

    const showProgressAnyway =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("showProgress") === "1";

    if (!hasCompletedQuest("Pandemonium") && !showProgressAnyway) {
        return `
            ${getPageStyles()}

            <section class="sailing-page">
                <h1>Sailing</h1>

                <div class="sailing-lockout card">
                    <p class="sailing-lockout-message">
                        Sorry laddie, you need your swimming diploma before you
                        can access a boat.
                    </p>

                    <p>
                        <a href="?showProgress=1">
                            But click here if you want to see your progress anyway
                        </a>
                    </p>
                </div>
            </section>
        `;
    }

    const shipBuildsResponse = await fetch("/data/sailing/ship_builds.json");
    if (!shipBuildsResponse.ok) {
        throw new Error(`Failed to load ship builds: HTTP ${shipBuildsResponse.status}`);
    }
    const shipBuilds = await shipBuildsResponse.json();

    const oceanHazardsResponse = await fetch("/data/sailing/ocean_hazards.json");
    if (!oceanHazardsResponse.ok) {
        throw new Error(`Failed to load ocean hazards: HTTP ${oceanHazardsResponse.status}`);
    }
    const OCEAN_HAZARDS = await oceanHazardsResponse.json();

    const {
        HULLS_RAFT,
        HULLS_SKIFF,
        HULLS_SLOOP,
        HELMS_RAFT,
        HELMS_SKIFF,
        HELMS_SLOOP,
        MASTS_AND_SAILS_RAFT,
        MASTS_AND_SAILS_SKIFF,
        MASTS_AND_SAILS_SLOOP,
        KEELS_SKIFF,
        KEELS_SLOOP,
        FACILITIES,
        FLAGS,
        TRIMS_SKIFF,
        TRIMS_SLOOP,
        BRAZIERS
    } = shipBuilds;

    const itemNameMap = buildItemNameMap();

    const obtainedSet = new Set(fileStore.obtained || []);
    const rolledSet = new Set(fileStore.rolled || []);

        const ships = [
    {
        title: "Raft",
        id: "raft",
        sections: [
            {
                title: "Hull",
                items: HULLS_RAFT
            },
            {
                title: "Helm",
                items: HELMS_RAFT
            },
            {
                title: "Mast and sails",
                items: MASTS_AND_SAILS_RAFT
            },
            {
                title: "Facilities",
                items: FACILITIES
            },
            {
                title: "Flags",
                items: FLAGS
            },
            {
                title: "Braziers",
                items: BRAZIERS
            }
        ]
    },
    {
        title: "Skiff",
        id: "skiff",
        sections: [
            {
                title: "Hull",
                items: HULLS_SKIFF
            },
            {
                title: "Helm",
                items: HELMS_SKIFF
            },
            {
                title: "Mast and sails",
                items: MASTS_AND_SAILS_SKIFF
            },
            {
                title: "Keel",
                items: KEELS_SKIFF
            },
            {
                title: "Facilities",
                items: FACILITIES
            },
            {
                title: "Flags",
                items: FLAGS
            },
            {
                title: "Trims",
                items: TRIMS_SKIFF
            },
            {
                title: "Braziers",
                items: BRAZIERS
            }
        ]
    },
    {
        title: "Sloop",
        id: "sloop",
        sections: [
            {
                title: "Hull",
                items: HULLS_SLOOP
            },
            {
                title: "Helm",
                items: HELMS_SLOOP
            },
            {
                title: "Mast and sails",
                items: MASTS_AND_SAILS_SLOOP
            },
            {
                title: "Keel",
                items: KEELS_SLOOP
            },
            {
                title: "Facilities",
                items: FACILITIES
            },
            {
                title: "Flags",
                items: FLAGS
            },
            {
                title: "Trims",
                items: TRIMS_SLOOP
            },
            {
                title: "Braziers",
                items: BRAZIERS
            }
        ]
    }
];

    const shipHtml = ships.map(({ title, id, sections }) =>
        renderShipSection(
            title,
            sections,
            itemNameMap,
            obtainedSet,
            rolledSet,
            ships,
            id
        )
    ).join("");

    const hazardHtml = OCEAN_HAZARDS.map((hazard) =>
        renderHazard(
            hazard,
            itemNameMap,
            obtainedSet,
            rolledSet,
            ships
        )
    ).join("");

    const bestBoatHtml = renderBestBoatVisual(
        ships,
        itemNameMap,
        obtainedSet,
        rolledSet
    );

return `
    ${getPageStyles()}

    <section class="sailing-page">

        <header class="sailing-intro">
            <h1>Sailing</h1>

            <p>
                Sweep the decks, hoist the sails, and set course for adventure! Check what things you can build on your ship and which hazards you can traverse!
            </p>
        </header>

        ${bestBoatHtml}

        ${shipHtml}

        <details
            class="sailing-section card sailing-hazards-section"
            id="ocean-hazards"
        >
            <summary class="sailing-section-header sailing-collapsible-header">
                <h2>Ocean Hazards</h2>
            </summary>

            <div class="sailing-hazards-content">
                <div class="sailing-hazards">
                    ${hazardHtml}
                </div>
            </div>
        </details>

    </section>
`;
}