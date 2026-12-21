import{f as c,k as F,l as G,R as j}from"./index-QN5oDOah.js";const x=["Easy","Medium","Hard","Elite"];function A(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function K(e={}){const t=Number(e.Attack||1),o=Number(e.Strength||1),n=Number(e.Defence||1),s=Number(e.Hitpoints||10),i=Number(e.Prayer||1),f=Number(e.Ranged||1),r=Number(e.Magic||1),a=.25*(n+s+Math.floor(i/2)),l=.325*(t+o),d=.325*Math.floor(f*1.5),u=.325*Math.floor(r*1.5);return Math.floor(a+Math.max(l,d,u))}function U(e,t,o){const n=t==="Combat"?K(e.player?.levels):e.player?.levels?.[t];return typeof n=="number"&&n>=o}function P(e,t,o){const n=e.player?.quests?.[t]??0;return o==="completed"?n===2:o==="started"?n>0:!1}function T(e,t){if(!t?.id)return!1;const o=e.obtained||[],n=e.rolled||[];return o.includes(t.id)&&n.includes(t.id)}function M(e,t){return e?.name?e.name:e?.id&&t?.has(e.id)?t.get(e.id):typeof e=="number"&&t?.has(e)?t.get(e):e?.id?`Item ${e.id}`:"Unknown item"}function V(e){return(e||[]).map(t=>typeof t=="number"?{id:t}:typeof t=="object"?t:{name:String(t)})}async function _(e,t,o){const n={skills:[],quests:[],items:[],itemGroups:[],rules:[],untracked:[]};let s=!0;for(const[a,l]of Object.entries(e?.skills||{}))U(t,a,l)||(n.skills.push(`${a} ${l}`),s=!1);for(const[a,l]of Object.entries(e?.quests||{}))if(!P(t,a,l)){const d=l==="completed"?"completed":"started";n.quests.push(`${a} (${d})`),s=!1}for(const a of e?.items||[])T(t,a)||(n.items.push(M(a,o)),s=!1);for(const a of e?.itemsAny||[]){const l=V(a);if(!l.some(u=>T(t,u))){const u=l.map(y=>M(y,o));n.itemGroups.push(`Any of: ${u.join(" / ")}`),s=!1}}const i=(e?.rulesAll||[]).filter(F),f=new Set(i);i.length&&(G(t,i,{trackMissing:!1})||(n.rules.push(i.join(" + ")),s=!1));for(const a of e?.rulesAll||[]){if(f.has(a))continue;const l=j[a];if(!l){n.rules.push(`${a} (missing)`),s=!1;continue}try{await l(t)||(n.rules.push(a),s=!1)}catch{n.rules.push(`${a} (error)`),s=!1}}const r=e?.rulesAny||[];if(r.length){let a=!1;const l=[];for(const d of r){const u=j[d];if(!u){l.push(`${d} (missing)`);continue}try{await u(t)?a=!0:l.push(d)}catch{l.push(`${d} (error)`)}}a||(n.rules.push(`Any of: ${l.join(" / ")}`),s=!1)}return e?.untracked?.length&&(n.untracked=[...e.untracked],s=!1),{met:s,missing:n}}function z(e){const t=[];return e.skills.length&&t.push(`Missing levels: ${e.skills.join(", ")}.`),e.quests.length&&t.push(`Missing quests: ${e.quests.join(", ")}.`),e.items.length&&t.push(`Missing items: ${e.items.join(", ")}.`),e.itemGroups.length&&t.push(`Missing item options: ${e.itemGroups.join("; ")}.`),e.rules.length&&t.push(`Missing rules: ${e.rules.join(", ")}.`),e.untracked.length&&t.push(`Untracked requirements: ${e.untracked.join(", ")}.`),t.map(o=>`<div class="diary-missing">${A(o)}</div>`).join("")}function Q(){return{items:c.items,player:c.player,obtained:c.obtained||[],rolled:c.rolled||[],filters:c.filters,missing:{items:new Set}}}async function Y(){if(!c.player)return`
            <h1>Achievement diaries</h1>
            <p>Please upload your files and player name on the Upload page first.</p>
        `;await c.ensureItemsLoaded();const e=new Map((c.items||[]).map(i=>[i.id,i.name])),n=(await(await fetch("/data/achievement_diaries.json")).json())?.diaries||{},s=[];for(const[i,f]of Object.entries(n)){const r=[];for(const a of x.filter(l=>f?.[l]?.length)){const l=f[a]||[];let d=0,u=0,y=0,k=0;const S=[];for(let g=0;g<l.length;g++){const D=l[g],v=!!c.player?.achievementDiaries?.[i]?.[a]?.tasks?.[g];let R=!1,E=!1,h="diary-status-blocked",m="Blocked",q="";if(v)h="diary-status-complete",m="Done",d+=1;else{const O=Q(),{met:B,missing:p}=await _(D.requirements,O,e);B?(h="diary-status-ready",m="Ready",R=!0,u+=1):p.skills.length>0&&p.quests.length===0&&p.items.length===0&&p.itemGroups.length===0&&p.rules.length===0&&p.untracked.length===0?(h="diary-status-trainable",m="Train levels",E=!0,y+=1):(h="diary-status-blocked",m="Blocked",k+=1),q=z(p)}S.push(`
                    <div class="diary-task ${h}"
                        data-completed="${v?"true":"false"}"
                        data-doable="${R?"true":"false"}"
                        data-trainable="${E?"true":"false"}">
                        <div class="diary-task-name">
                            ${A(D.name)}
                        </div>

                        <div class="diary-task-status">
                            ${m}
                        </div>

                        ${q}
                    </div>
                `)}const N=k===0;r.push(`
                <section
                    class="diary-tier"
                    data-fully-completable="${N?"true":"false"}"
                >
                    <h3 class="diary-tier-header">
                        <button
                            class="diary-toggle diary-tier-toggle"
                            type="button"
                            aria-expanded="true"
                        >
                            Hide
                        </button>

                        <span>${a}</span>

                        <span class="diary-tier-counts">
                            (${d} done,
                            ${u} ready,
                            ${y} trainable,
                            ${k} blocked)
                        </span>
                    </h3>

                    <div class="diary-tier-body">
                        <div class="diary-task-list">
                            ${S.join("")}
                        </div>
                    </div>
                </section>
            `)}s.push(`
            <section class="diary-region">
                <div class="diary-region-header">
                    <button
                        class="diary-toggle diary-region-toggle"
                        type="button"
                        aria-expanded="true"
                    >
                        Hide
                    </button>

                    <h2>${A(i)}</h2>
                </div>

                <div class="diary-region-body">
                    ${r.join("")}
                </div>
            </section>
        `)}return`
        <h1>Achievement diaries</h1>

        <div class="diary-filters">
            <label class="diary-filter">
                <input
                    type="checkbox"
                    id="hideCompletedDiaries"
                    ${c.filters?.hideCompletedDiaries?"checked":""}
                >
                Hide completed tasks
            </label>

            <label class="diary-filter">
                <input
                    type="checkbox"
                    id="hideIncompletableDiaries"
                    ${c.filters?.hideIncompletableDiaries?"checked":""}
                >
                Hide blocked tasks
            </label>

            <button
                class="diary-action"
                type="button"
                id="toggleCompletableTiers"
            ></button>

            <button
                class="diary-action"
                type="button"
                id="foldAllDiaries"
            >
                Hide all
            </button>

            <button
                class="diary-action"
                type="button"
                id="unfoldAllDiaries"
            >
                Show all
            </button>
        </div>

        <div class="diary-list" id="diaryList">
            ${s.length?s.join(""):"<p>No diary data loaded yet.</p>"}
        </div>
    `}function H(e){const t=c.filters?.hideCompletedDiaries,o=c.filters?.hideIncompletableDiaries,n=c.filters?.showOnlyCompletableTiers,s=e.querySelectorAll(".diary-task");for(const r of s){const a=r.dataset.completed==="true",l=r.dataset.doable==="true",d=r.dataset.trainable==="true",y=t&&a||o&&(!a&&!l&&!d);r.style.display=y?"none":""}const i=e.querySelectorAll(".diary-tier");for(const r of i){if(n&&r.dataset.fullyCompletable!=="true"){r.style.display="none";continue}const a=Array.from(r.querySelectorAll(".diary-task")).some(l=>l.style.display!=="none");r.style.display=a?"":"none"}const f=e.querySelectorAll(".diary-region");for(const r of f){const a=Array.from(r.querySelectorAll(".diary-tier")).some(l=>l.style.display!=="none");r.style.display=a?"":"none"}}async function $(e){const t={...c.filters,...e};await c.setFilters(t);const o=document.getElementById("diaryList");o&&H(o)}function I(e,t){e.textContent=t?"Show":"Hide",e.setAttribute("aria-expanded",t?"false":"true")}function C(e,t){e.classList.toggle("is-collapsed",t);const o=e.querySelector(".diary-region-toggle");o&&I(o,t)}function w(e,t){e.classList.toggle("is-collapsed",t);const o=e.querySelector(".diary-tier-toggle");o&&I(o,t)}function L(e,t){e.textContent=t?"Show all tiers":"Show only completable tiers"}let b=null;function Z(){J();const e=document.getElementById("diaryList");e&&H(e);const t=document.getElementById("toggleCompletableTiers");t&&L(t,!!c.filters?.showOnlyCompletableTiers);const o=async s=>{s.target.id==="hideCompletedDiaries"&&await $({hideCompletedDiaries:s.target.checked}),s.target.id==="hideIncompletableDiaries"&&await $({hideIncompletableDiaries:s.target.checked})},n=async s=>{if(s.target.id==="foldAllDiaries"){document.querySelectorAll(".diary-region").forEach(i=>C(i,!0)),document.querySelectorAll(".diary-tier").forEach(i=>w(i,!0));return}if(s.target.id==="unfoldAllDiaries"){document.querySelectorAll(".diary-region").forEach(i=>C(i,!1)),document.querySelectorAll(".diary-tier").forEach(i=>w(i,!1));return}if(s.target.classList.contains("diary-region-toggle")){const i=s.target.closest(".diary-region");i&&C(i,!i.classList.contains("is-collapsed"))}if(s.target.classList.contains("diary-tier-toggle")){const i=s.target.closest(".diary-tier");i&&w(i,!i.classList.contains("is-collapsed"))}if(s.target.id==="toggleCompletableTiers"){const i=!c.filters?.showOnlyCompletableTiers;await $({showOnlyCompletableTiers:i}),L(s.target,i)}};document.addEventListener("change",o),document.addEventListener("click",n),b=()=>{document.removeEventListener("change",o),document.removeEventListener("click",n)}}function J(){typeof b=="function"&&b(),b=null}export{Y as default,Z as init,J as teardown};
