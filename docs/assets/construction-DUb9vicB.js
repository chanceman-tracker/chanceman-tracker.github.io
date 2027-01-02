import{f as p}from"./index-CQYWuQtW.js";const w="constructionUsefulOnly",x="constructionAvailableOnly";function c(t){return String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;")}function b(t){return String(t||"").toLowerCase().replace(/[^a-z0-9]/g,"")}function S(t){const e=String(t||"").trim(),r=new Set([e]);e.endsWith("s")?r.add(e.slice(0,-1)):r.add(`${e}s`);const n={Planks:["Plank"],"Oak planks":["Oak plank"],"Teak planks":["Teak plank"],"Mahogany planks":["Mahogany plank"],"Bronze bars":["Bronze bar"],"Iron bars":["Iron bar"],"Steel bars":["Steel bar"],"Mithril bars":["Mithril bar"],"Adamantite bars":["Adamantite bar"],"Runite bars":["Runite bar"],"Lead bars":["Lead bar"]};for(const o of n[e]||[])r.add(o);return[...r]}function C(){const t=new Map;for(const e of p.items||[]){const r=b(e?.name);r&&(t.has(r)||t.set(r,[]),t.get(r).push(e))}return t}function A(t,e){for(const r of S(t)){const n=e.get(b(r));if(n?.length)return n[0]}return null}function q(t,e,r){return t?r.has(t.id)&&e.has(t.id):!1}function $(t){return Number(p.player?.levels?.[t]??1)}function L(t){return Number(p.player?.quests?.[t]??0)===2}function R(){const t=p.player||{};return Number(t.questPoints??t.quest_points??t.questpoints??t.quests?.questPoints??t.quests?.quest_points??0)}function I(t){return b(t)==="nails"}function N(t,e,r){let n=!1;for(const o of r.values())for(const s of o)if(b(s?.name).endsWith("nails")&&(n=!0,q(s,t,e)))return!0;return!n}function z(t,e,r,n){if(!t)return!0;if(I(t))return N(r,n,e);const o=A(t,e);return o?q(o,r,n):!0}function k(t,e,r,n){const o=[],s=[];for(const l of t||[]){const a=z(l.name,e,r,n),i={...l,available:a};o.push(i),a||s.push(i)}return{resolved:o,missing:s,allAvailable:s.length===0}}function O(t,e){if(e==null||String(e).trim()==="")return[];const r=String(e).trim(),n=String(t||"").toLowerCase(),o=[];if(n.includes("quest point")){const s=Number(r);return Number.isFinite(s)&&o.push({type:"questPoints",required:s,label:"Quest points"}),o}if(n.endsWith(" level")){const s=r.match(/^\s*(\d+)/);if(s){const a=n.replace(/\s+level$/,"").trim().replace(/\b\w/g,i=>i.toUpperCase());o.push({type:"skill",skill:a,required:Number(s[1]),label:`${a} level`})}const l=r.match(/\+\s*(.+)$/);return l?o.push(...v(l[1])):!s&&r&&o.push(...v(r)),o}return n.includes("quest")?v(r):[]}function v(t){return String(t||"").split(/\r?, /).map(e=>e.trim()).filter(Boolean).map(e=>({type:"quest",quest:e,label:"Quest"}))}function P(t,e,r,n,o){const s=e?.meta?.gLabel,l=O(s,t.requirement),a=[];for(const i of l){if(i.type==="skill"){const u=$(i.skill);u<i.required&&a.push({...i,current:u});continue}if(i.type==="quest"){L(i.quest)||a.push(i);continue}if(i.type==="questPoints"){const u=R();u<i.required&&a.push({...i,current:u})}}return{requirements:l,missing:a,allAvailable:a.length===0}}function U(t,e,r,n){return k(t||[],e,r,n)}function _(t,e,r,n){return k(t||[],e,r,n)}function g(t,e,r,n,o){const s=U(t.materials,r,n,o),l=_(t.tools,r,n,o),a=$("Construction"),i=a<t.level?[{skill:"Construction",required:t.level,current:a}]:[],u=P(t,e);let m="available";return s.missing.length||l.missing.length?m="missing-materials":i.length?m="missing-levels":u.missing.length&&(m="missing-rules"),{state:m,materialStatus:s,toolStatus:l,missingLevels:i,additionalStatus:u}}function j(t){const e=String(t||"").trim().replace(/\s+/g,"_");return`https://oldschool.runescape.wiki/w/${encodeURIComponent(e)}`}function B(t){return`
        <a
            href="${c(j(t))}"
            target="_blank"
            rel="noopener noreferrer"
        >${c(t)}</a>
    `}function M(t){return`
        <div class="construction-materials">
            <div class="construction-materials-title">Materials</div>
            <div class="construction-material-list">
                ${t.resolved.filter(e=>e.quantity!==0&&e.quantity!=="0").map(e=>`
                    <span
                        class="construction-material ${e.available?"construction-material--available":"construction-material--missing"}"
                        title="${c(e.available?"Available":"Not yet rolled and obtained")}"
                    >
                        <span class="construction-material-indicator">
                            ${e.available?"✓":"✗"}
                        </span>
                        ${c(e.quantity)} ${c(e.name)}
                    </span>
                `).join("")}
            </div>
        </div>
    `}function E(t,e){if(!t.note)return"";const r=e?.meta?.fLabel,n=r&&!/^notes?$/i.test(r)?`${r}: `:"";return`
        <div class="construction-note">
            <strong>${c(n)}</strong>${c(t.note)}
        </div>
    `}function T(t){return t.requirements.length?`
        <div class="construction-extra-requirements">
            <strong>${c(t.requirements.map(e=>e.type==="skill"?`${e.skill} ${e.required}`:e.type==="questPoints"?`${e.required} quest points`:e.quest).join(", "))}</strong>
        </div>
    `:""}function Q(t){const e=[];t.materialStatus.missing.length&&e.push(`Missing materials: ${t.materialStatus.missing.map(n=>c(n.name)).join(", ")}`),t.toolStatus.missing.length&&e.push("Missing saw or hammer");for(const n of t.missingLevels)e.push(`Requires ${c(n.required)} Construction <span class="construction-current">(currently ${c(n.current)})</span>`);for(const n of t.additionalStatus.missing)n.type==="skill"?e.push(`Requires ${c(n.required)} ${c(n.skill)} <span class="construction-current">(currently ${c(n.current)})</span>`):n.type==="questPoints"?e.push(`Requires ${c(n.required)} quest points <span class="construction-current">(currently ${c(n.current)})</span>`):n.type==="quest"&&e.push(`Requires ${c(n.quest)}`);return e.length?`
        <div class="construction-missing ${t.state==="missing-levels"?"construction-missing--levels":"construction-missing--red"}">
            ${e.join("<br>")}
        </div>
    `:""}function F(t,e,r,n,o){const s=g(t,e,r,n,o),l=s.state==="available"?"Available":s.state==="missing-levels"?"Level required":s.state==="missing-rules"?"Requirement required":"Missing materials",a=t.upgrade?'<span class="construction-upgrade">Upgrade</span>':"";return`
        <article class="construction-hotspot construction-hotspot--${s.state}">
            <div class="construction-hotspot-header">
                <h3>${B(t.name)}</h3>
                ${a}
                <div class="construction-hotspot-labels">
                    <span class="construction-status">${l}</span>
                </div>
            </div>

            <div class="construction-requirements">
                <span>
                    <img src="/images/Construction_icon.png" alt="Construction level">
                    <strong>${c(t.level)}</strong>
                </span>
            </div>

            ${E(t,e)}
            ${T(s.additionalStatus)}
            ${M(s.materialStatus)}
            ${Q(s)}
        </article>
    `}function y(t){return String(t||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}function H(){return typeof window>"u"?!1:window.localStorage.getItem(w)==="true"}function W(){return typeof window>"u"?!1:window.localStorage.getItem(x)==="true"}function G(t,e,r,n,o,s,l,a){const i=o?t.items.filter(d=>d.useful):t.items,u=s?i.filter(d=>g(d,t,e,r,n).state==="available"):i;if(!u.length)return"";const m=i.some(d=>g(d,t,e,r,n).state==="available"),f=`${y(l)}-${y(t.name)}-${a}`;return`
        <details
            class="construction-subsection${m?" construction-subsection--available":""}"
            id="${c(f)}"
        >
            <summary class="construction-subsection-header">
                <span>${c(t.name)}</span>
            </summary>
            <div class="construction-hotspots">
                ${u.map(d=>F(d,t,e,r,n)).join("")}
            </div>
        </details>
    `}function K(t){const e=Number(t);return Number.isFinite(e)?e.toLocaleString("en-US"):c(t)}function V(t,e,r,n,o,s,l){const a=t.sections.filter(m=>{const f=o?m.items.filter(d=>d.useful):m.items;return f.length?s?f.some(d=>g(d,m,e,r,n).state==="available"):!0:!1});if(!a.length)return"";const i=a.some(m=>(o?m.items.filter(d=>d.useful):m.items).some(d=>g(d,m,e,r,n).state==="available")),u=a.map((m,f)=>G(m,e,r,n,o,s,t.name,f)).filter(Boolean).join("");return u?`
        <details
            class="construction-room card${i?" construction-room--available":""}"
            id="room-${l}"
        >
            <summary class="construction-room-header">
                <h2>
                    <img src="/images/Construction_icon.png" alt="Construction level"> ${c(t.level)} | ${c(t.name)} | <img src="/images/Coins_10000.png" alt="Coins"> ${K(t.cost)}
                </h2>
            </summary>
            <div class="construction-room-content">
                ${u}
            </div>
        </details>
    `:""}function Y(){return`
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
    `}async function J(){if(!p.player||!p.obtained||!p.rolled)return`
            <h1>Construction</h1>
            <p>
                Please upload your files and player name on the Upload page first.
            </p>
        `;await p.ensureItemsLoaded();const t=await fetch("/data/construction_rooms.json");if(!t.ok)throw new Error("Failed to load construction rooms");const e=await t.json(),r=C(),n=new Set(p.obtained||[]),o=new Set(p.rolled||[]),s=H(),l=W(),a=e.map((i,u)=>V(i,r,n,o,s,l,u)).filter(Boolean).join("");return`
        ${Y()}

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
                        ${s?"checked":""}
                        onchange="localStorage.setItem('constructionUsefulOnly', this.checked ? 'true' : 'false'); location.reload();"
                    >
                    Useful builds only
                </label>

                <label class="construction-setting-label">
                    <input
                        type="checkbox"
                        id="construction-available-only"
                        ${l?"checked":""}
                        onchange="localStorage.setItem('constructionAvailableOnly', this.checked ? 'true' : 'false'); location.reload();"
                    >
                    Only show items I can build
                </label>
            </div>

            ${a||`
                <p>
                    No Construction builds match the current filter.
                </p>
            `}
        </section>

    `}export{J as default};
