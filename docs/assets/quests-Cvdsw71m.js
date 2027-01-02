import{Q as P}from"./questPoints-B1dBdpc5.js";import{f as l,R as T}from"./index-BuN61C1b.js";const E={"Another Cook's Quest":"canCompleteRFDAnotherCooksQuest",Culinaromancer:"canCompleteRecipeForDisasterCulinaromancer","Evil Dave":"canCompleteRFDFreeingEvilDave","King Awowogei":"canCompleteRFDFreeingKingAwowogei","Lumbridge Guide":"canCompleteRFDFreeingTheLumbridgeGuide","Mountain Dwarf":"canCompleteRFDFreeingTheMountainDwarf","Pirate Pete":"canCompleteRFDFreeingPiratePete","Sir Amik Varze":"canCompleteRFDFreeingSirAmikVarse","Skrach Uglogwee":"canCompleteRFDFreeingSkrachUglologwee","Wartface & Bentnoze":"canCompleteRFDFreeingTheGoblinGenerals"},M={"Clock Tower":"Ice gloves can be used instead of the Bucket of water, requiring 50 Mining.","Demon Slayer":"An untradable Waterskin(3) can be used instead of a Bucket of water. Buy this at Ali Morrisane's.","Mage Arena I":"You can use Surge Sacks instead of needing runes.","Elemental Workshop I":"You can use a Costume needle instead of a normal needle, but you still need thread.","The Red Reef":"You can use Surge Sacks instead of needing a cannon. Any other range weapon should also work.","Enakhra's Lament":"You can pick up a lit candle which is untradable.","Shadows of Custodia":"You can use a Barbarian fishing rod instead of a regular fishing rod.","Pirate's Treasure":"Two ways to solve this one. Can use crop circle in Brimhaven to smuggle karamja rum. Drop it inside puro-puro, pick it up in another crop circle location before it despawns. Do not teleport with it (even fairy rings are a no-go). Alternatively, you can buy the rum right before your membership expires, and log out in brimhaven. When your membership has expired, you will be in Lumbridge with a nice bottle of rum in your inventory.","Twilight's Promise":"You can use a training bow if you do not have any short-ranged weapons.","The Fremennik Trials":"You can use an untradable cabbage from Draynor Manor.","The Fremennik Isles":"You can complete fremennik isles without (uncured) yak-hide by paying vanligga's tax and using her shop mid quest.","Bone Voyage":"The prerequisite quests shown here are mostly just so you gain enough museum kudos."};function C(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function R(e){return e.replace(/[’']/g,"").replace(/&/g,"and").toLowerCase().replace(/[^a-z0-9]/g,"")}function A(e){return`canComplete${e.replace(/[’']/g,"").replace(/&/g,"and").split(/[^A-Za-z0-9]+/g).filter(Boolean).map(n=>n.charAt(0).toUpperCase()+n.slice(1)).join("")}`}function D(e){return e.replace(/^canComplete/,"").replace(/([a-z0-9])([A-Z])/g,"$1 $2").replace(/([A-Z])([A-Z][a-z])/g,"$1 $2").trim()}const G=new Map(Object.entries(T).filter(([e])=>e.startsWith("canComplete")).map(([e,a])=>[R(e.replace(/^canComplete/,"")),a]));function N(e){if(e.startsWith("Recipe for Disaster - ")){const n=e.replace("Recipe for Disaster - ",""),s=E[n];return s?{fn:T[s],expectedNames:[s]}:null}const a=[e,e.split(" - ")[0],e.split(":")[0]];for(const n of a){const s=R(n),c=G.get(s);if(c)return{fn:c,expectedNames:a.map(A)}}return{fn:null,expectedNames:a.map(A)}}function x(e,a){const n={skills:[],items:[],itemGroups:[],prereqQuests:[],questPointsRequired:e?.missing?.questPointsRequired??0,questPointsCurrent:e?.missing?.questPointsCurrent};Array.isArray(e?.missing?.skills)&&e.missing.skills.length&&(n.skills=[...e.missing.skills].sort((i,r)=>i.localeCompare(r)));const s=new Set((e?.obtained||[]).map(i=>typeof i=="object"?i.id:i)),c=new Set,p=new Set([...e?.missing?.suppressedItemIds??[]].map(String));if(Array.isArray(e?.missing?.itemGroups)&&(n.itemGroups=e.missing.itemGroups.map(i=>{if(Array.isArray(i))return i.forEach(r=>c.add(r)),i.map(r=>typeof r=="string"?r:a.get(r)??`Item ${r}`);if(i?.options){i.options.forEach(t=>{t.forEach(o=>c.add(o))});const r=i.filterObtained?i.options.map(t=>t.filter(o=>!s.has(o))).filter(t=>t.length>0):i.options;return r.length?{options:[...new Map(r.map(t=>[t.slice().sort().join(","),t])).values()].map(t=>t.map(o=>typeof o=="string"?o:a.get(o)??`Item ${o}`))}:null}return null}).filter(Boolean)),e?.missing?.items?.size){for(const i of e.missing.items)c.has(i)||p.has(String(i))||n.items.push(a.get(i)??`Item ${i}`);n.items.sort((i,r)=>i.localeCompare(r))}return Array.isArray(e?.missing?.prereqQuests)&&(n.prereqQuests=[...e.missing.prereqQuests].sort((i,r)=>i.localeCompare(r))),n}function Q(e){const a=Array.isArray(e?.prereqQuests)?e.prereqQuests:[],n=Array.isArray(e?.skills)?e.skills:[],s=Array.isArray(e?.items)?e.items:[],c=Array.isArray(e?.itemGroups)?e.itemGroups:[],p=e?.questPointsRequired??0,i=e?.questPointsCurrent,r=[];if(a.length){const m=a.map(D);r.push(`Missing prerequisite quests: ${m.join(", ")}.`)}if(p&&typeof i=="number"){const m=Math.max(0,p-i);r.push(`Missing quest points: ${m} (need ${p}).`)}if(n.length&&r.push(`Missing levels: ${n.join(", ")}.`),s.length&&r.push(`Missing items: ${s.join(", ")}.`),c.length){const m=c.map(t=>Array.isArray(t)?`Any of: ${t.join(" / ")}`:t?.options?`Any of: ${t.options.map(u=>u.length>1?`(${u.join(" + ")})`:u[0]).join(" / ")}`:"").filter(Boolean).join("; ");r.push(`Missing item options: ${m}.`)}return r.length?r.map(m=>`<div class="quest-missing">${m}</div>`).join(""):'<div class="quest-missing">Missing requirements.</div>'}function I(e){if(!e)return 0;const a=Array.isArray(e.items)?e.items.length:0,n=Array.isArray(e.itemGroups)?e.itemGroups.length:0;return a+n}function $(e){return Array.isArray(e?.prereqQuests)&&e.prereqQuests.length>0}function v({ignoreSkillLevels:e=!1}={}){return{items:l.items,obtained:l.obtained||[],rolled:l.rolled||[],player:l.player,filters:l.filters,ignoreSkillLevels:e,missing:{items:new Set,itemGroups:[],itemGroupKeys:new Set,skills:[],skillKeys:new Set,prereqQuests:[],prereqQuestKeys:new Set,questPointsRequired:0,questPointsCurrent:l.player?.questPoints??0}}}async function O(){if(!l.player)return`
            <h1>Quests</h1>
            <p>Please upload your files and player name on the Upload page first or open the tracker through the Chanceman Tracker Sync plugin.</p>
        `;await l.ensureItemsLoaded();const e=new Map((l.items||[]).map(t=>[t.id,t.name])),a=Object.keys(P).sort((t,o)=>t.localeCompare(o)),n=[];for(const t of a){const u=(l.player.quests?.[t]??0)===2;let d=!1,h=!1,q={items:[],itemGroups:[]};if(!u){const w=N(t);if(w?.fn){const k=v();try{d=await w.fn(k)}catch(y){console.warn(`[quests] Failed requirement check for: ${t}`,y)}if(!d){q=x(k,e);try{const y=v({ignoreSkillLevels:!0});h=await w.fn(y)}catch(y){console.warn(`[quests] Failed trainable requirement check for: ${t}`,y)}}}else{const k=w?.expectedNames??[A(t)];console.warn(`[quests] Missing requirement check for: ${t}. Expected one of: ${k.join(", ")}`)}}let f="quest-status-blocked",g="Not completed";u?(f="quest-status-complete",g="Completed"):d?(f="quest-status-ready",g="Can complete"):h&&(f="quest-status-trainable",g="Train levels"),!u&&!d&&Q(q),n.push({questName:t,isCompleted:u,isDoable:d,isTrainable:h,missingItems:q,statusClass:f,statusLabel:g})}const s=!!l.filters?.questSortByMissingItems;n.sort((t,o)=>{if(s){const h=$(t.missingItems),q=$(o.missingItems);if(h!==q)return h?1:-1;const f=I(t.missingItems),g=I(o.missingItems);if(f!==g)return f-g}const u=t.isDoable&&!t.isCompleted?0:t.isTrainable&&!t.isCompleted?1:2,d=o.isDoable&&!o.isCompleted?0:o.isTrainable&&!o.isCompleted?1:2;return u!==d?u-d:t.questName.localeCompare(o.questName)});const c=n.map(t=>{const o=!t.isCompleted&&!t.isDoable?Q(t.missingItems):"",u=l.filters?.isFreeToPlay?null:M[t.questName],d=u?`<span class="clue-step-info quest-info" tabindex="0" aria-label="Quest information" title="${C(u)}">i</span>`:"";return`
            <div class="quest-row ${t.statusClass}"
                data-completed="${t.isCompleted?"true":"false"}"
                data-doable="${t.isDoable?"true":"false"}"
                data-trainable="${t.isTrainable?"true":"false"}"
                data-name="${t.questName.toLowerCase()}">
                <div class="quest-name">
                    <span class="quest-title">${C(t.questName)}</span>
                    ${d}
                    <a
                        class="quest-wiki-link"
                        href="https://oldschool.runescape.wiki/w/${encodeURIComponent(t.questName.replace(/ /g,"_"))}"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View ${C(t.questName)} on the OSRS Wiki"
                        aria-label="View ${C(t.questName)} on the OSRS Wiki"
                    >
                        <img src="/images/wiki.png" style="width: 32px" />
                    </a>
                </div>
                <div class="quest-status">${t.statusLabel}</div>
                ${o}
            </div>
        `}),p=(l.filters?.questSearch??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;"),i=l.player?.quests?.["Shield of Arrav"]===2,m=(l.filters?.heroesQuestGang??"phoenix")!=="black_arm";return`
        <h1>Quests</h1>
        <div class="quest-filters">
            <label class="quest-filter">
                <span>Search quests</span>
                <input type="search" id="questSearch" value="${p}" placeholder="Quest name">
            </label>
            <label class="quest-filter">
                <input type="checkbox" id="hideCompletedQuests" ${l.filters?.hideCompletedQuests?"checked":""}>
                Hide completed quests
            </label>
            <label class="quest-filter">
                <input type="checkbox" id="hideIncompletableQuests" ${l.filters?.hideIncompletableQuests?"checked":""}>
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
            ${i?`
                <label class="quest-filter quest-filter-gang">
                    <span>Black arm gang</span>
                    <span class="toggle-switch">
                        <input type="checkbox" id="heroesQuestGangToggle" ${m?"checked":""} aria-label="Which Shield of Arrav gang?">
                        <span class="toggle-slider" aria-hidden="true"></span>
                    </span>
                    <span>Phoenix gang</span>
                </label>
            `:""}
        </div>
        <div class="quest-list" id="questList">
            ${c.join("")}
        </div>
    `}function F(e){const a=l.filters?.hideCompletedQuests,n=l.filters?.hideIncompletableQuests,s=(l.filters?.questSearch||"").trim().toLowerCase(),c=e.querySelectorAll(".quest-row");for(const p of c){const i=p.dataset.completed==="true",r=p.dataset.doable==="true",m=p.dataset.trainable==="true",t=p.dataset.name||"",o=!s||t.includes(s),d=a&&i||n&&(!i&&!r&&!m)||!o;p.style.display=d?"none":""}}async function b(e,a={}){const n={...l.filters,...e};if(a.immediate?l.setFilters(n):await l.setFilters(n),a.rerender){window.dispatchEvent(new PopStateEvent("popstate"));return}const s=document.getElementById("questList");s&&F(s)}let S=null;function U(){L();const e=document.getElementById("questList");e&&F(e);const a=async s=>{s.target.id==="hideCompletedQuests"&&await b({hideCompletedQuests:s.target.checked}),s.target.id==="hideIncompletableQuests"&&await b({hideIncompletableQuests:s.target.checked}),s.target.id==="heroesQuestGangToggle"&&await b({heroesQuestGang:s.target.checked?"phoenix":"black_arm"},{rerender:!0}),s.target.id==="questSortToggle"&&await b({questSortByMissingItems:s.target.checked},{rerender:!0})},n=s=>{s.target.id==="questSearch"&&b({questSearch:s.target.value},{immediate:!0})};document.addEventListener("change",a),document.addEventListener("input",n),S=()=>{document.removeEventListener("change",a),document.removeEventListener("input",n)}}function L(){typeof S=="function"&&S(),S=null}export{O as default,U as init,L as teardown};
