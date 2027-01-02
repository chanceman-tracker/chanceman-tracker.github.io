import {
    areNpcSkillsMet,
    isNpcBlockedByFilters,
    isNpcObtainable,
    isRuleObtainable,
    isSourceHiddenByFilters
} from "./itemVisibility.js";
import { fileStore } from "../storage/fileStore.js";
import { canReachNpc, evaluateRule } from "./itemAvailability.js";
import { NPC_DATA } from "../../public/data/npcData.js";
import { isIronmanAccount } from "./playerState.js";
import { hasTelegrabRunes } from "./requirements.js";

/*
    Returns true when a rule contains a direct skill-level requirement.

    This is used to distinguish "Other" sources that are immediately
    obtainable from those that are obtainable but require a skill level.
*/
function ruleContainsSkillRequirement(rule) {
    if (!rule || typeof rule === "string") return false;

    if (Array.isArray(rule)) {
        return rule.some((subRule) => ruleContainsSkillRequirement(subRule));
    }

    if (typeof rule !== "object") return false;

    if (rule.skill && rule.level !== undefined) {
        return true;
    }

    if (
        Array.isArray(rule.skills) &&
        rule.skills.some(
            (req) => req?.skill && req.level !== undefined
        )
    ) {
        return true;
    }

    return (
        ruleContainsSkillRequirement(rule.any) ||
        ruleContainsSkillRequirement(rule.all)
    );
}

function sourceHasSkillRequirement(source) {
    if (!source) return false;

    if (Array.isArray(source.skill)) {
        if (source.skill.length && source.level !== undefined) {
            return true;
        }
    } else if (source.skill && source.level !== undefined) {
        return true;
    }

    return ruleContainsSkillRequirement(source.rule);
}

/*
    Returns true when the source's houseRule is satisfied.

    A source with no houseRule does not require any additional check.

    When "Allow other players' houses" is enabled, the houseRule is
    bypassed entirely.

    When it is disabled, the houseRule must be satisfied normally.
*/
async function isHouseRuleMet(source, ctx) {
    if (!source?.houseRule) {
        return true;
    }

    if (ctx.filters?.allowOthersHouses) {
        return true;
    }

    return await evaluateRule(source.houseRule, ctx);
}

/*
    Evaluates an "other" source.

    The source's normal rule must always be met first.

    If the source has a houseRule and "Allow other players' houses" is
    disabled, the houseRule must also be met.

    Keeping this logic in one helper prevents the normal source rule and
    house rule from being incorrectly combined into a new { all: [...] }
    rule before evaluation.
*/
async function isOtherSourceObtainable(source, ctx) {
    if (!source) return false;

    const ruleMet = await evaluateRule(source.rule, ctx);

    if (!ruleMet) {
        return false;
    }

    const houseRuleMet = await isHouseRuleMet(source, ctx);

    return houseRuleMet;
}

export async function isItemObtainable(item, ctx) {
    const src = item.sources || {};

    /*
        Shops are only obtainable if the item has been rolled.
    */
    if (fileStore.rolled.includes(item.id)) {
        // === Shops ===
        if (src.shops) {
            for (const rule of Object.values(src.shops)) {
                if (await isRuleObtainable(rule, ctx)) {
                    return true;
                }
            }
        }

        // === Spawns ===
        if (src.spawns) {
            for (const rule of Object.values(src.spawns)) {
                if (await isRuleObtainable(rule, ctx)) {
                    return true;
                }
            }
        }
    }

    // === Drops ===
    if (src.drops) {
        for (const npc of Object.keys(src.drops)) {
            if (await isNpcObtainable(npc, ctx)) {
                return true;
            }
        }
    }

    // === Other ===
    if (src.other) {
        for (const obj of Object.values(src.other)) {
            if (isSourceHiddenByFilters(obj, ctx)) continue;

            if (await isOtherSourceObtainable(obj, ctx)) {
                return true;
            }
        }
    }

    return false;
}

/*
    Determines which item section an obtainable item belongs to.
*/

/* move skilling npcs to skill reqs met*/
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

/* remove gwd from that*/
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

function isSkillingDrop(npcName) {
    if (EXCLUDED_SKILLING_DROPS.has(npcName)) {
        return false;
    }

    const skills = NPC_DATA[npcName]?.skill || [];

    return skills.some(skill =>
        SKILLING_DROP_SKILLS.has(skill.toLowerCase())
    );
}

/* actual rank calcs*/
export async function getObtainabilityRank(item, ctx) {
    const src = item.sources || {};
    const name = item.name.toLowerCase();
    const id = item.id;

    if (
        ctx.filters?.isSlayerLocked &&
        item.tags?.includes("Slayertask-only")
    ) {
        return { rank: 9, name };
    }

    const rolled = fileStore.rolled?.includes(id);
    const isIronman = isIronmanAccount(ctx.player);

    // Rank 1: Easy rolls
    if (src.drops) {
        for (const npcName of Object.keys(src.drops)) {
            if (!(await isNpcObtainable(npcName, ctx))) continue;

            const tags = NPC_DATA[npcName]?.tags || [];

            if (
                tags.includes("easy") ||
                (tags.includes("jon") && !isIronman)
            ) {
                return { rank: 1, name };
            }
        }
    }

    // Rank 2: Spawns
    if (src.spawns) {
        if (rolled) {
            for (const rule of Object.values(src.spawns)) {
                if (await isRuleObtainable(rule, ctx)) {
                    return { rank: 3, name };
                }
            }
        }

        if (
            ctx.filters?.allowTelegrab &&
            await hasTelegrabRunes(ctx)
        ) {
            for (const rule of Object.values(src.spawns)) {
                if (
                    !rule ||
                    rule === "No requirements" ||
                    await evaluateRule(rule, ctx)
                ) {
                    return { rank: 2, name };
                }
            }
        }
    }
    
    // Rank 3: Buyable items
    if (rolled && src.shops) {
        for (const rule of Object.values(src.shops)) {
            if (await isRuleObtainable(rule, ctx)) {
                return { rank: 3, name };
            }
        }
    }

    // Rank 4: Other sources without skill requirements
    // Rank 5: Other sources with skill requirements
    if (src.other) {
        let hasSkillSource = false;

        for (const obj of Object.values(src.other)) {
            if (isSourceHiddenByFilters(obj, ctx)) continue;

            if (await isOtherSourceObtainable(obj, ctx)) {
                if (!sourceHasSkillRequirement(obj)) {
                    return { rank: 4, name };
                }

                hasSkillSource = true;
            }
        }

        if (hasSkillSource) {
            return { rank: 5, name };
        }
    }

     // Rank 5: Skilling drops with requirements met
    // Rank 6: Combat drops with requirements met
    // Rank 7: Reachable drops or other sources with unmet skill requirements
    if (src.drops) {
        let hasSkillMetSkillingDrop = false;
        let hasSkillMetCombatDrop = false;
        let hasUnmetSkillDrop = false;

        for (const npcName of Object.keys(src.drops)) {
            if (isNpcBlockedByFilters(npcName, ctx)) continue;
            if (!(await canReachNpc(npcName, ctx))) continue;

            const npc = NPC_DATA[npcName];
            const skillsMet = areNpcSkillsMet(npcName, ctx);

            if (!skillsMet) {
                hasUnmetSkillDrop = true;
                continue;
            }

            // Clue drops are deferred until after rank 7 checks.
            if (npc?.tags?.includes("clue")) continue;

            if (isSkillingDrop(npcName)) {
                hasSkillMetSkillingDrop = true;
            } else {
                hasSkillMetCombatDrop = true;
            }
        }

        if (hasSkillMetSkillingDrop) {
            return { rank: 5, name };
        }

        if (hasSkillMetCombatDrop) {
            return { rank: 6, name };
        }

        if (hasUnmetSkillDrop) {
            return { rank: 7, name };
        }
    }

    // Rank 7: Other sources that are obtainable once skill levels are met
    if (src.other) {
        const levelIgnoredCtx = {
            ...ctx,
            ignoreSkillLevels: true,
            suppressMissing: true,
            ruleEvalKey: `${ctx.ruleEvalKey || "base"}:ignoreLevels`,
            missing: {
                ...ctx.missing,
                suppressMissing: true,
            },
        };

        for (const obj of Object.values(src.other)) {
            if (isSourceHiddenByFilters(obj, ctx)) continue;
            if (!obj?.rule) continue;

            const ruleMetWithoutLevels = await evaluateRule(
                obj.rule,
                levelIgnoredCtx
            );

            if (!ruleMetWithoutLevels) continue;

            let houseRuleSkills = [];

            if (obj.houseRule && !ctx.filters?.allowOthersHouses) {
                const tracker = [];

                const houseRuleMet = await evaluateRule(
                    obj.houseRule,
                    ctx,
                    { houseRuleSkillTracker: tracker }
                );

                if (!houseRuleMet) {
                    if (!tracker.length) continue;

                    const lowestBySkill = new Map();

                    for (const { skill, level } of tracker) {
                        const current = lowestBySkill.get(skill);

                        if (current === undefined || level < current) {
                            lowestBySkill.set(skill, level);
                        }
                    }

                    houseRuleSkills = [...lowestBySkill].map(
                        ([skill, level]) => ({ skill, level })
                    );
                }
            }

            return { rank: 7, name, houseRuleSkills };
        }
    }

    // Rank 8: Clue rewards
    if (item.tags?.includes("clue-reward-only")) {
        return { rank: 8, name };
    }

    // Rank 9: Unobtainable
    return { rank: 9, name };
}
