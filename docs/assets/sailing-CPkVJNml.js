import{f as b}from"./index-CQYWuQtW.js";const K={mast:["Wooden mast and linen sails","Oak mast and linen sails","Teak mast and canvas sails","Mahogany mast and canvas sails","Camphor mast and canvas sails","Ironwood mast and cotton sails","Rosewood mast and cotton sails"],helm:["Bronze helm","Iron helm","Steel helm","Mithril helm","Adamant helm","Rune helm","Dragon helm"],keel:["Bronze keel","Iron keel","Steel keel","Mithril keel","Adamant keel","Rune keel","Dragon keel"]};function W(i,e){const l={mast:["Mast and sails","Mast"],helm:["Helm"],keel:["Keel"]}[i];return l?e.flatMap(r=>r.sections.filter(s=>l.includes(s.title)).flatMap(s=>s.items||[])):[]}function L(i,e,t,l,r){const s=K[i.type];if(!s)return!1;const a=s.indexOf(i.minimum);if(a===-1)return!1;const n=W(i.type,r);for(let g=a;g<s.length;g++){const o=n.find(p=>p.name===s[g]);if(!o)continue;const m=I(o,e,t,l,r);if(m.materialStatus.missing.length===0&&m.missingEquipment.length===0&&m.missingRules.length===0&&m.missingSkills.length===0)return!0}return!1}function E(i){return String(i||"").toLowerCase().replace(/[^a-z0-9]/g,"")}function Q(i){const e=String(i||"").trim(),t=new Set([e]);e.endsWith("s")?t.add(e.slice(0,-1)):t.add(`${e}s`);const l={Planks:["Plank"],"Oak planks":["Oak plank"],"Teak planks":["Teak plank"],"Mahogany planks":["Mahogany plank"],"Camphor planks":["Camphor plank"],"Ironwood planks":["Ironwood plank"],"Rosewood planks":["Rosewood plank"],"Bronze bars":["Bronze bar"],"Iron bars":["Iron bar"],"Steel bars":["Steel bar"],"Mithril bars":["Mithril bar"],"Adamantite bars":["Adamantite bar"],"Runite bars":["Runite bar"],"Cupronickel bars":["Cupronickel bar"],"Lead bars":["Lead bar"],"Bronze nails":["Bronze nails"],"Iron nails":["Iron nails"],"Steel nails":["Steel nails"],"Mithril nails":["Mithril nails"],"Adamantite nails":["Adamantite nails"],"Rune nails":["Rune nails"],"Dragon nails":["Dragon nails"],Ropes:["Rope"],"Ropes ":["Rope"],"Ray barbs":["Ray barb"],"Dragon sheets":["Dragon sheet"],"Dragon metal sheet":["Dragon metal sheet"],"Te salt":["Te salt"],"Efh salt":["Efh salt"],"Urt salt":["Urt salt"]};for(const r of l[e]||[])t.add(r);return[...t]}function G(){const i=new Map;for(const e of b.items||[]){const t=E(e?.name);t&&(i.has(t)||i.set(t,[]),i.get(t).push(e))}return i}function T(i,e){for(const t of Q(i)){const l=e.get(E(t));if(l?.length)return l[0]}return null}function A(i,e,t){return i?t.has(i.id)&&e.has(i.id):!1}function u(i){return Number(b.player?.levels?.[i]??1)}function f(i){return Number(b.player?.quests?.[i]??0)===2}function h(i,e,t){return t.has(i)&&e.has(i)}function Z(i,e){const t=u("Woodcutting");return[{id:1351,level:1},{id:1349,level:1},{id:1353,level:6},{id:1361,level:11},{id:1355,level:21},{id:1357,level:31},{id:1359,level:41},{id:6739,level:61},{id:20011,level:61},{id:13241,level:61},{id:23862,level:71}].any(r=>t>=r.level&&h(r.id,i,e))}function V(i,e){return f("Recipe for Disaster - Another Cook's Quest")&&h(6667,i,e)}function X(i,e){return u("Smithing")>=30&&u("Sailing")>=12&&f("Pandemonium")&&f("The Knight's Sword")&&h(2347,i,e)&&h(2325,i,e)&&h(2353,i,e)}function J(i,e){return u("Sailing")>=22&&u("Fishing")>=10&&f("Pandemonium")&&h(973,i,e)}function Y(i,e){return u("Slayer")>=51&&u("Construction")>=48&&u("Sailing")>=45&&u("Hunter")>=45&&u("Woodcutting")>=40&&u("Crafting")>=34&&f("Pandemonium")&&Z(i,e)&&h(401,i,e)}const ii={canGoDiving:V,canCompletePryingTimes:X,canCompleteCurrentAffairs:J,canCompleteTroubledTortugans:Y};function C(i){const e=[];for(const[t,l]of Object.entries(i||{})){const r=u(t);r<l&&e.push({skill:t,required:l,current:r})}return e}function ei(i,e,t,l,r){const s=[];for(const a of i||[]){let n=!1;if(a?.type&&a?.minimum)n=L(a,e,t,l,r);else if(a?.exact){const g=T(a.exact,e);n=A(g,t,l)}n||s.push(a)}return s}function si(i,e,t,l){const r=[],s=[];for(const[a,n]of i){const g=T(a,e),o=A(g,t,l),m={name:a,quantity:n,item:g,available:o};r.push(m),o||s.push(m)}return{resolved:r,missing:s,allAvailable:s.length===0}}function d(i){return String(i??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;")}function F(i,e){return e?`
        <a
            href="${d(e)}"
            target="_blank"
            rel="noopener noreferrer"
        >${d(i)}</a>
    `:d(i)}function ai(i){return`
        <div class="sailing-requirements">
            <span>
                Sailing:
                <strong>${d(i.sailing)}</strong>
            </span>
            <span>
                Construction:
                <strong>${d(i.construction)}</strong>
            </span>
        </div>
    `}function ti(i){return`
        <div class="sailing-materials">
            <div class="sailing-materials-title">Materials</div>
            <div class="sailing-material-list">
                ${i.resolved.map(e=>`
                    <span
                        class="sailing-material ${e.available?"sailing-material--available":"sailing-material--missing"}"
                        title="${e.available?"Available":e.item?"Not yet rolled and obtained":"Item not found in items.json"}"
                    >
                        <span class="sailing-material-indicator">
                            ${e.available?"✓":"✗"}
                        </span>
                        ${d(e.quantity)} ${d(e.name)}
                    </span>
                `).join("")}
            </div>
        </div>
    `}function I(i,e,t,l,r){const s=si(i.materials||[],e,t,l),a=C({Sailing:i.sailing,Construction:i.construction}),n=ei(i.requirements?.equipment,e,t,l,r),g=[];for(const m of i.requirements?.rulesAll||[]){const p=ii[m];if(!p){console.warn(`Unknown Sailing requirement rule: ${m}`),g.push(m);continue}p(t,l)||g.push(m)}let o="available";return s.missing.length?o="missing-materials":n.length?o="missing-equipment":a.length?o="missing-levels":g.length&&(o="missing-rules"),{state:o,materialStatus:s,missingSkills:a,missingEquipment:n,missingRules:g}}function ni(i,e,t,l,r,s={}){const a=I(i,e,t,l,r),n=a.missingSkills.length?`
            <div class="sailing-missing sailing-missing--levels">
                ${a.missingSkills.map(c=>`
                    Requires ${d(c.required)} ${d(c.skill)}
                    <span class="sailing-current">
                        (currently ${d(c.current)})
                    </span>
                `).join("<br>")}
            </div>
        `:"",g=a.materialStatus.missing.length?`
            <div class="sailing-missing sailing-missing--materials">
                Missing:
                ${a.materialStatus.missing.map(c=>d(c.name)).join(", ")}
            </div>
        `:"",o=a.missingEquipment.length?`
        <div class="sailing-missing sailing-missing--equipment">
            Requires:
            ${a.missingEquipment.map(c=>d(c.minimum?`${c.minimum} or better`:c.exact)).join(", ")}
        </div>
    `:"",m=a.missingRules.length?`
            <div class="sailing-missing sailing-missing--rules">
                Requires:
                ${a.missingRules.map(c=>d(c)).join(", ")}
            </div>
        `:"",p=s.crew?`
            <div class="sailing-extra">
                Crew:
                <strong>${d(s.crew)}</strong>
            </div>
        `:"",v=Number.isFinite(Number(s.xp))?`
            <div class="sailing-extra">
                XP:
                <strong>${d(s.xp)}</strong>
            </div>
        `:"";return`
        <article class="sailing-option sailing-option--${a.state}">
            <div class="sailing-option-header">
                <h3>
                    ${F(i.name,i.wiki)}
                </h3>

                <span class="sailing-status">
                    ${a.state==="available"?"Available":a.state==="missing-levels"?"Level required":a.state==="missing-equipment"?"Boat equipment required":a.state==="missing-rules"?"Quest required":"Missing materials"}
                </span>
            </div>

            ${ai(i)}

            ${p}
            ${v}

            ${ti(a.materialStatus)}

            ${n}
            ${o}
            ${m}
            ${g}
        </article>
    `}function li(i,e,t,l,r,s,a=null){const n=a&&i==="Facilities"?e.filter(o=>Array.isArray(o.boat)&&o.boat.includes(a)):e,g=i.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");return`
        <details class="sailing-subsection" id="${d(g)}">
            <summary class="sailing-subsection-header">
                <span>${d(i)}</span>
            </summary>

            <div class="sailing-options">
                ${n.map(o=>ni(o,t,l,r,s)).join("")}
            </div>
        </details>
    `}function ri(i,e,t,l,r,s,a){return`
        <details class="sailing-ship-section card" id="${d(a)}">
            <summary class="sailing-ship-header">
                <h2>${d(i)}</h2>
            </summary>

            <div class="sailing-ship-content">
                ${e.map(n=>li(n.title,n.items,t,l,r,s,i)).join("")}
            </div>
        </details>
    `}function oi(i,e,t,l,r){const s=[];for(const n of i.equipment||[]){let g=!1;if(typeof n=="string"){const o=T(n,e);g=A(o,t,l)}else n?.type&&n?.minimum&&(g=L(n,e,t,l,r));g||s.push(typeof n=="string"?n:`${n.minimum} or better`)}const a=C(i.skills||{});return i.impossible?{state:"red",missingEquipment:s,missingSkills:a,reason:i.note||"There is no equipment that prevents this hazard."}:s.length?{state:"red",missingEquipment:s,missingSkills:a,reason:null}:a.length?{state:"purple",missingEquipment:s,missingSkills:a,reason:null}:{state:"green",missingEquipment:[],missingSkills:[],reason:null}}function gi(i,e,t,l,r){const s=oi(i,e,t,l,r);let a="";if(s.state==="green"&&(a=`
            <div class="sailing-hazard-message sailing-hazard-message--green">
                Safe to enter.
            </div>
        `),s.state==="purple"&&(a=`
            <div class="sailing-hazard-message sailing-hazard-message--purple">
                Requires:
                ${s.missingSkills.map(n=>`
                    ${d(n.required)} ${d(n.skill)}
                    <span class="sailing-current">
                        (currently ${d(n.current)})
                    </span>
                `).join(", ")}
            </div>
        `),s.state==="red"){const n=s.missingEquipment.length?`
                <div>
                    Missing:
                    ${s.missingEquipment.map(o=>d(o)).join(", ")}
                </div>
            `:"",g=s.missingSkills.length?`
                <div>
                    Also requires:
                    ${s.missingSkills.map(o=>`
                        ${d(o.required)} ${d(o.skill)}
                    `).join(", ")}
                </div>
            `:"";a=`
            <div class="sailing-hazard-message sailing-hazard-message--red">
                ${n}
                ${g}
                ${s.reason?`<div>${d(s.reason)}</div>`:""}
            </div>
        `}return`
        <article class="sailing-hazard sailing-hazard--${s.state}">
            <div class="sailing-hazard-header">
                <h3>
                    ${F(i.name,i.wiki)}
                </h3>

                <span class="sailing-hazard-status">
                    ${s.state==="green"?"Safe":s.state==="purple"?"Higher level required":"Equipment required"}
                </span>
            </div>

            <div class="sailing-hazard-details">
                            <div>
                <strong>Equipment:</strong>
                ${i.equipment?.length?i.equipment.map(n=>typeof n=="string"?d(n):n?.type&&n?.minimum?d(`${n.minimum} or better`):"").join(", "):"None"}
            </div>

                <div>
                    <strong>Skill requirements:</strong>
                    ${Object.keys(i.skills||{}).length?Object.entries(i.skills).map(([n,g])=>`${d(n)} ${d(g)}`).join(", "):"None"}
                </div>
            </div>

            ${a}
        </article>
    `}const di=new Set(["Hull","Helm","Mast and sails","Keel"]),mi=new Set(["Facilities","Flags","Trims","Braziers"]);function ci(i,e,t,l,r){return i.sections.map(s=>{let a=s.items||[];s.title==="Facilities"&&(a=a.filter(o=>Array.isArray(o.boat)&&o.boat.includes(i.title)));const n=a.map(o=>({...o,buildStatus:I(o,e,t,l,r)})),g=n.filter(o=>{const m=o.buildStatus;return m.materialStatus.missing.length===0&&m.missingEquipment.length===0&&m.missingRules.length===0});return{...s,items:n,availableItems:g}})}function ui(i,e,t,l){const r=u("Sailing"),s=i.filter(g=>g.title==="Raft"?!0:g.title==="Skiff"?r>=15:g.title==="Sloop"?r>=50:!1);let a=null,n=-1;for(const g of s){const o=ci(g,e,t,l,i),m=o.reduce((c,k)=>c+k.availableItems.length,0),p={Raft:1,Skiff:2,Sloop:3}[g.title]||0,v=a&&{Raft:1,Skiff:2,Sloop:3}[a.title]||0;(m>n||m===n&&p>v)&&(a={...g,sections:o},n=m)}return a}function pi(i){return i.availableItems.length?i.availableItems[i.availableItems.length-1]:di.has(i.title)&&i.items.length?i.items[0]:null}function B(i){const e=i.buildStatus;if(!e||e.materialStatus.missing.length||e.missingEquipment.length||e.missingRules.length||!e.missingSkills.length)return"";const t=[],l=Number(i.sailing)||0,r=Number(i.construction)||0;return l>0&&u("Sailing")<l&&t.push(`${l} Sailing required`),r>0&&u("Construction")<r&&t.push(`${r} Construction required`),t}function bi(i){if(mi.has(i.title))return i.availableItems.length?`
            <td class="sailing-best-boat-cell">
                <div class="sailing-best-boat-upgrade-list">
                    ${i.availableItems.map(s=>`
                        <div class="sailing-best-boat-upgrade-entry">
                            <div class="sailing-best-boat-upgrade-name">
                                ${d(s.name)}
                            </div>

                            ${(()=>{const a=B(s);return a.length?`<div class="sailing-best-boat-missing-level">
                                        ${a.map(n=>`<div>${d(n)}</div>`).join("")}
                                    </div>`:""})()}
                        </div>
                    `).join("")}
                </div>
            </td>
        `:`
                <td class="sailing-best-boat-cell">
                    <div class="sailing-best-boat-none">
                        None
                    </div>
                </td>
            `;const e=pi(i);if(!e)return`
            <td class="sailing-best-boat-cell">
                <div class="sailing-best-boat-none">
                    None
                </div>
            </td>
        `;const t=i.items[0],l=e===t;e.buildStatus;const r=B(e);return`
        <td class="sailing-best-boat-cell">
            <div class="sailing-best-boat-upgrade">
                <div class="sailing-best-boat-upgrade-name">
                    ${d(e.name)}
                </div>

                ${l?`
                    <div class="sailing-best-boat-upgrade-status sailing-best-boat-upgrade-status--fallback">
                        Base option
                    </div>
                `:""}

                ${r.length?`
                        <div class="sailing-best-boat-missing-level">
                            ${r.map(s=>`
                                <div>${d(s)}</div>
                            `).join("")}
                        </div>
                    `:""}
            </div>
        </td>
    `}function hi(i,e,t,l){const r=ui(i,e,t,l);if(!r)return"";const s=r.sections;return`
        <section class="sailing-best-boat card">
            <div class="sailing-best-boat-header">
                <h2>
                    Best boat: ${d(r.title)}
                </h2>

                <div class="sailing-best-boat-image-wrapper">
                    <img
                        src="/images/sailing/${encodeURIComponent(r.title)}.png"
                        alt="${d(r.title)}"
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
                            ${s.map(a=>`
                                <th scope="col">
                                    ${d(a.title)}
                                </th>
                            `).join("")}
                        </tr>
                    </thead>

                    <tbody>
                        <tr>
                            ${s.map(a=>bi(a)).join("")}
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    `}function M(){return`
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
    `}async function vi(){if(!b.player||!b.obtained||!b.rolled)return`
            <h1>Sailing</h1>
            <p>
                Please upload your files and player name on the Upload page first.
            </p>
        `;await b.ensureItemsLoaded();const i=typeof window<"u"&&new URLSearchParams(window.location.search).get("showProgress")==="1";if(!f("Pandemonium")&&!i)return`
            ${M()}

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
        `;const e=await fetch("/data/sailing/ship_builds.json");if(!e.ok)throw new Error(`Failed to load ship builds: HTTP ${e.status}`);const t=await e.json(),l=await fetch("/data/sailing/ocean_hazards.json");if(!l.ok)throw new Error(`Failed to load ocean hazards: HTTP ${l.status}`);const r=await l.json(),{HULLS_RAFT:s,HULLS_SKIFF:a,HULLS_SLOOP:n,HELMS_RAFT:g,HELMS_SKIFF:o,HELMS_SLOOP:m,MASTS_AND_SAILS_RAFT:p,MASTS_AND_SAILS_SKIFF:v,MASTS_AND_SAILS_SLOOP:c,KEELS_SKIFF:k,KEELS_SLOOP:j,FACILITIES:w,FLAGS:y,TRIMS_SKIFF:H,TRIMS_SLOOP:_,BRAZIERS:$}=t,x=G(),z=new Set(b.obtained||[]),q=new Set(b.rolled||[]),S=[{title:"Raft",id:"raft",sections:[{title:"Hull",items:s},{title:"Helm",items:g},{title:"Mast and sails",items:p},{title:"Facilities",items:w},{title:"Flags",items:y},{title:"Braziers",items:$}]},{title:"Skiff",id:"skiff",sections:[{title:"Hull",items:a},{title:"Helm",items:o},{title:"Mast and sails",items:v},{title:"Keel",items:k},{title:"Facilities",items:w},{title:"Flags",items:y},{title:"Trims",items:H},{title:"Braziers",items:$}]},{title:"Sloop",id:"sloop",sections:[{title:"Hull",items:n},{title:"Helm",items:m},{title:"Mast and sails",items:c},{title:"Keel",items:j},{title:"Facilities",items:w},{title:"Flags",items:y},{title:"Trims",items:_},{title:"Braziers",items:$}]}],O=S.map(({title:R,id:D,sections:U})=>ri(R,U,x,z,q,S,D)).join(""),P=r.map(R=>gi(R,x,z,q,S)).join(""),N=hi(S,x,z,q);return`
    ${M()}

    <section class="sailing-page">

        <header class="sailing-intro">
            <h1>Sailing</h1>

            <p>
                Sweep the decks, hoist the sails, and set course for adventure! Check what things you can build on your ship and which hazards you can traverse!
            </p>
        </header>

        ${N}

        ${O}

        <details
            class="sailing-section card sailing-hazards-section"
            id="ocean-hazards"
        >
            <summary class="sailing-section-header sailing-collapsible-header">
                <h2>Ocean Hazards</h2>
            </summary>

            <div class="sailing-hazards-content">
                <div class="sailing-hazards">
                    ${P}
                </div>
            </div>
        </details>

    </section>
`}export{vi as default};
