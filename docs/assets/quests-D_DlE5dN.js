import{Q as E}from"./questPoints-B1dBdpc5.js";import{f as o,R}from"./index-Bd0dmosN.js";const F={"Another Cook's Quest":"canCompleteRFDAnotherCooksQuest",Culinaromancer:"canCompleteRecipeForDisasterCulinaromancer","Evil Dave":"canCompleteRFDFreeingEvilDave","King Awowogei":"canCompleteRFDFreeingKingAwowogei","Lumbridge Guide":"canCompleteRFDFreeingTheLumbridgeGuide","Mountain Dwarf":"canCompleteRFDFreeingTheMountainDwarf","Pirate Pete":"canCompleteRFDFreeingPiratePete","Sir Amik Varze":"canCompleteRFDFreeingSirAmikVarse","Skrach Uglogwee":"canCompleteRFDFreeingSkrachUglologwee","Wartface & Bentnoze":"canCompleteRFDFreeingTheGoblinGenerals"},M={"Clock Tower":"Ice gloves can be used instead of the Bucket of water, requiring 50 Mining.","Demon Slayer":"An untradable Waterskin(3) can be used instead of a Bucket of water. Buy this at Ali Morrisane's.","Mage Arena I":"You can use Surge Sacks instead of needing runes.","Elemental Workshop I":"You can use a Costume needle instead of a normal needle, but you still need thread.","The Red Reef":"You can use Surge Sacks instead of needing a cannon. Any other range weapon should also work.","Enakhra's Lament":"You can pick up a lit candle which is untradable.","Shadows of Custodia":"You can use a Barbarian fishing rod instead of a regular fishing rod.","Pirate's Treasure":"Two ways to solve this one. Can use crop circle in Brimhaven to smuggle karamja rum. Drop it inside puro-puro, pick it up in another crop circle location before it despawns. Do not teleport with it (even fairy rings are a no-go). Alternatively, you can buy the rum right before your membership expires, and log out in brimhaven. When your membership has expired, you will be in Lumbridge with a nice bottle of rum in your inventory.","Twilight's Promise":"You can use a training bow if you do not have any short-ranged weapons.","The Fremennik Trials":"You can use an untradable cabbage from Draynor Manor."};function k(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function T(e){return e.replace(/[’']/g,"").replace(/&/g,"and").toLowerCase().replace(/[^a-z0-9]/g,"")}function A(e){return`canComplete${e.replace(/[’']/g,"").replace(/&/g,"and").split(/[^A-Za-z0-9]+/g).filter(Boolean).map(i=>i.charAt(0).toUpperCase()+i.slice(1)).join("")}`}function D(e){return e.replace(/^canComplete/,"").replace(/([a-z0-9])([A-Z])/g,"$1 $2").replace(/([A-Z])([A-Z][a-z])/g,"$1 $2").trim()}const G=new Map(Object.entries(R).filter(([e])=>e.startsWith("canComplete")).map(([e,a])=>[T(e.replace(/^canComplete/,"")),a]));function N(e){if(e.startsWith("Recipe for Disaster - ")){const i=e.replace("Recipe for Disaster - ",""),s=F[i];return s?{fn:R[s],expectedNames:[s]}:null}const a=[e,e.split(" - ")[0],e.split(":")[0]];for(const i of a){const s=T(i),p=G.get(s);if(p)return{fn:p,expectedNames:a.map(A)}}return{fn:null,expectedNames:a.map(A)}}function L(e,a){const i={skills:[],items:[],itemGroups:[],prereqQuests:[],questPointsRequired:e?.missing?.questPointsRequired??0,questPointsCurrent:e?.missing?.questPointsCurrent};Array.isArray(e?.missing?.skills)&&e.missing.skills.length&&(i.skills=[...e.missing.skills].sort((n,l)=>n.localeCompare(l)));const s=new Set((e?.obtained||[]).map(n=>typeof n=="object"?n.id:n)),p=new Set,m=new Set([...e?.missing?.suppressedItemIds??[]].map(String));if(Array.isArray(e?.missing?.itemGroups)&&(i.itemGroups=e.missing.itemGroups.map(n=>{if(Array.isArray(n)){n.forEach(u=>p.add(u));const l=n.filter(u=>!s.has(u));return l.length?l.map(u=>typeof u=="string"?u:a.get(u)??`Item ${u}`):null}if(n?.options){n.options.forEach(t=>{t.forEach(r=>p.add(r))});const l=n.options.map(t=>t.filter(r=>!s.has(r))).filter(t=>t.length>0);return l.length?{options:[...new Map(l.map(t=>[t.slice().sort().join(","),t])).values()].map(t=>t.map(r=>typeof r=="string"?r:a.get(r)??`Item ${r}`))}:null}return null}).filter(Boolean)),e?.missing?.items?.size){for(const n of e.missing.items)p.has(n)||m.has(String(n))||i.items.push(a.get(n)??`Item ${n}`);i.items.sort((n,l)=>n.localeCompare(l))}return Array.isArray(e?.missing?.prereqQuests)&&(i.prereqQuests=[...e.missing.prereqQuests].sort((n,l)=>n.localeCompare(l))),i}function Q(e){const a=Array.isArray(e?.prereqQuests)?e.prereqQuests:[],i=Array.isArray(e?.skills)?e.skills:[],s=Array.isArray(e?.items)?e.items:[],p=Array.isArray(e?.itemGroups)?e.itemGroups:[],m=e?.questPointsRequired??0,n=e?.questPointsCurrent,l=[];if(a.length){const u=a.map(D);l.push(`Missing prerequisite quests: ${u.join(", ")}.`)}if(m&&typeof n=="number"){const u=Math.max(0,m-n);l.push(`Missing quest points: ${u} (need ${m}).`)}if(i.length&&l.push(`Missing levels: ${i.join(", ")}.`),s.length&&l.push(`Missing items: ${s.join(", ")}.`),p.length){const u=p.map(t=>Array.isArray(t)?`Any of: ${t.join(" / ")}`:t?.options?`Any of: ${t.options.map(c=>c.length>1?`(${c.join(" + ")})`:c[0]).join(" / ")}`:"").filter(Boolean).join("; ");l.push(`Missing item options: ${u}.`)}return l.length?l.map(u=>`<div class="quest-missing">${u}</div>`).join(""):'<div class="quest-missing">Missing requirements.</div>'}function I(e){if(!e)return 0;const a=Array.isArray(e.items)?e.items.length:0,i=Array.isArray(e.itemGroups)?e.itemGroups.length:0;return a+i}function $(e){return Array.isArray(e?.prereqQuests)&&e.prereqQuests.length>0}function v({ignoreSkillLevels:e=!1}={}){return{items:o.items,obtained:o.obtained||[],rolled:o.rolled||[],player:o.player,filters:o.filters,ignoreSkillLevels:e,missing:{items:new Set,itemGroups:[],itemGroupKeys:new Set,skills:[],skillKeys:new Set,prereqQuests:[],prereqQuestKeys:new Set,questPointsRequired:0,questPointsCurrent:o.player?.questPoints??0}}}async function O(){if(!o.player)return`
            <h1>Quests</h1>
            <p>Please upload your files and player name on the Upload page first or open the tracker through the Chanceman Tracker Sync plugin.</p>
        `;await o.ensureItemsLoaded();const e=new Map((o.items||[]).map(t=>[t.id,t.name])),a=Object.keys(E).sort((t,r)=>t.localeCompare(r)),i=[];for(const t of a){const c=(o.player.quests?.[t]??0)===2;let d=!1,h=!1,q={items:[],itemGroups:[]};if(!c){const w=N(t);if(w?.fn){const C=v();try{d=await w.fn(C)}catch(y){console.warn(`[quests] Failed requirement check for: ${t}`,y)}if(!d){q=L(C,e);try{const y=v({ignoreSkillLevels:!0});h=await w.fn(y)}catch(y){console.warn(`[quests] Failed trainable requirement check for: ${t}`,y)}}}else{const C=w?.expectedNames??[A(t)];console.warn(`[quests] Missing requirement check for: ${t}. Expected one of: ${C.join(", ")}`)}}let f="quest-status-blocked",g="Not completed";c?(f="quest-status-complete",g="Completed"):d?(f="quest-status-ready",g="Can complete"):h&&(f="quest-status-trainable",g="Train levels"),!c&&!d&&Q(q),i.push({questName:t,isCompleted:c,isDoable:d,isTrainable:h,missingItems:q,statusClass:f,statusLabel:g})}const s=!!o.filters?.questSortByMissingItems;i.sort((t,r)=>{if(s){const h=$(t.missingItems),q=$(r.missingItems);if(h!==q)return h?1:-1;const f=I(t.missingItems),g=I(r.missingItems);if(f!==g)return f-g}const c=t.isDoable&&!t.isCompleted?0:t.isTrainable&&!t.isCompleted?1:2,d=r.isDoable&&!r.isCompleted?0:r.isTrainable&&!r.isCompleted?1:2;return c!==d?c-d:t.questName.localeCompare(r.questName)});const p=i.map(t=>{const r=!t.isCompleted&&!t.isDoable?Q(t.missingItems):"",c=o.filters?.isFreeToPlay?null:M[t.questName],d=c?`<span class="clue-step-info quest-info" tabindex="0" aria-label="Quest information" title="${k(c)}">i</span>`:"";return`
            <div class="quest-row ${t.statusClass}"
                data-completed="${t.isCompleted?"true":"false"}"
                data-doable="${t.isDoable?"true":"false"}"
                data-trainable="${t.isTrainable?"true":"false"}"
                data-name="${t.questName.toLowerCase()}">
                <div class="quest-name">
                    <span class="quest-title">${k(t.questName)}</span>
                    ${d}
                    <a
                        class="quest-wiki-link"
                        href="https://oldschool.runescape.wiki/w/${encodeURIComponent(t.questName.replace(/ /g,"_"))}"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View ${k(t.questName)} on the OSRS Wiki"
                        aria-label="View ${k(t.questName)} on the OSRS Wiki"
                    >
                        <img src="/images/wiki.png" style="width: 32px" />
                    </a>
                </div>
                <div class="quest-status">${t.statusLabel}</div>
                ${r}
            </div>
        `}),m=(o.filters?.questSearch??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;"),n=o.player?.quests?.["Shield of Arrav"]===2,u=(o.filters?.heroesQuestGang??"phoenix")!=="black_arm";return`
        <h1>Quests</h1>
        <div class="quest-filters">
            <label class="quest-filter">
                <span>Search quests</span>
                <input type="search" id="questSearch" value="${m}" placeholder="Quest name">
            </label>
            <label class="quest-filter">
                <input type="checkbox" id="hideCompletedQuests" ${o.filters?.hideCompletedQuests?"checked":""}>
                Hide completed quests
            </label>
            <label class="quest-filter">
                <input type="checkbox" id="hideIncompletableQuests" ${o.filters?.hideIncompletableQuests?"checked":""}>
                Hide incompletable quests
            </label>
            <label class="quest-filter">
                <span>Sort A-Z</span>
                <span class="toggle-switch">
                    <input type="checkbox" id="questSortToggle" ${s?"checked":""} aria-label="Sort quests by least missing items">
                    <span class="toggle-slider" aria-hidden="true"></span>
                </span>
                <span>Least missing items</span>
            </label>
            ${n?`
                <label class="quest-filter quest-filter-gang">
                    <span>Black arm gang</span>
                    <span class="toggle-switch">
                        <input type="checkbox" id="heroesQuestGangToggle" ${u?"checked":""} aria-label="Which Shield of Arrav gang?">
                        <span class="toggle-slider" aria-hidden="true"></span>
                    </span>
                    <span>Phoenix gang</span>
                </label>
            `:""}
        </div>
        <div class="quest-list" id="questList">
            ${p.join("")}
        </div>
    `}function P(e){const a=o.filters?.hideCompletedQuests,i=o.filters?.hideIncompletableQuests,s=(o.filters?.questSearch||"").trim().toLowerCase(),p=e.querySelectorAll(".quest-row");for(const m of p){const n=m.dataset.completed==="true",l=m.dataset.doable==="true",u=m.dataset.trainable==="true",t=m.dataset.name||"",r=!s||t.includes(s),d=a&&n||i&&(!n&&!l&&!u)||!r;m.style.display=d?"none":""}}async function b(e,a={}){const i={...o.filters,...e};if(a.immediate?o.setFilters(i):await o.setFilters(i),a.rerender){window.dispatchEvent(new PopStateEvent("popstate"));return}const s=document.getElementById("questList");s&&P(s)}let S=null;function U(){x();const e=document.getElementById("questList");e&&P(e);const a=async s=>{s.target.id==="hideCompletedQuests"&&await b({hideCompletedQuests:s.target.checked}),s.target.id==="hideIncompletableQuests"&&await b({hideIncompletableQuests:s.target.checked}),s.target.id==="heroesQuestGangToggle"&&await b({heroesQuestGang:s.target.checked?"phoenix":"black_arm"},{rerender:!0}),s.target.id==="questSortToggle"&&await b({questSortByMissingItems:s.target.checked},{rerender:!0})},i=s=>{s.target.id==="questSearch"&&b({questSearch:s.target.value},{immediate:!0})};document.addEventListener("change",a),document.addEventListener("input",i),S=()=>{document.removeEventListener("change",a),document.removeEventListener("input",i)}}function x(){typeof S=="function"&&S(),S=null}export{O as default,U as init,x as teardown};
