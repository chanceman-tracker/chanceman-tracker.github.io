import{C as $,a as A}from"./config-BS53vI6F.js";import{f as F}from"./index-CQYWuQtW.js";let v=null;const R="chancebookRolledItemsFilters";function W(){const e={search:"",sort:"desc",hideFull:!1,onlyZero:!1,hideItemsets:!1,hideFlatpacks:!1,hidePoisoned:!1,onlyPersonal:!1,highlightPersonal:!1};try{const a=JSON.parse(localStorage.getItem(R)||"{}");return{...e,...a}}catch{return e}}function G(e){try{localStorage.setItem(R,JSON.stringify(e))}catch{}}function w(e){return Number(e||0).toLocaleString()}function N(e){return String(e??"").replace(/[&<>"']/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[a])}async function Q(){const e=await fetch("/data/items.json");if(!e.ok)throw new Error("Could not load the item database.");return e.json()}async function X(){const e=await fetch(`${$}/functions/v1/chancebook-public-data`,{headers:{apikey:A}}),a=await e.json().catch(()=>({}));if(!e.ok)throw new Error(a.error||`Chancebook request failed (${e.status}).`);return a}function ee(e){e.querySelectorAll("img[data-src]").forEach(n=>{n.dataset.src&&(n.src=n.dataset.src,delete n.dataset.src)})}function te(e,a,n){const S=new Map((a||[]).map(t=>[Number(t.itemId),Number(t.count||0)]));return e.map(t=>{const s=S.get(Number(t.id))||0,l=n>0?s/n*100:0;return{...t,playerCount:s,percentage:l}}).map(t=>`
        <a
            class="chancebook-item-count-row"
            data-link
            href="/item?id=${encodeURIComponent(t.id)}"
            data-item-name="${N(String(t.name||"").toLowerCase())}"
            data-itemset="${(t.tags||[]).includes("itemset")}"
            data-flatpack="${(t.tags||[]).includes("flatpack")}"
            data-poisoned="${/\((?:p\+{0,2}|kp)\)$/i.test(String(t.name||"").trim())}"
            data-count="${t.playerCount}"
            data-percentage="${t.percentage}"
        >
            <span class="chancebook-item-count-image-wrap">
                <img
                    data-src="/images/${encodeURIComponent(t.image||"")}"
                    alt=""
                    loading="lazy"
                    onerror="this.hidden = true"
                >
            </span>

            <span class="chancebook-item-count-name">
                ${N(t.name)}
            </span>

            <span class="chancebook-item-count-details">
                <strong>${w(t.playerCount)} / ${w(n)}</strong>
                <small>${t.percentage.toFixed(1)}%</small>
            </span>
        </a>
    `).join("")}async function se(){return`
        <style>
            .chancebook-item-count-page {
                width: 100%;
            }

            .chancebook-item-count-controls {
                display: grid;
                grid-template-columns: minmax(180px, 1fr) auto;
                gap: 12px 20px;
                align-items: center;
                margin: 20px 0;
                padding: 16px;
                border: 1px solid var(--border-color, #444);
                border-radius: 10px;
            }

            .chancebook-item-count-search {
                width: 100%;
                min-width: 0;
                box-sizing: border-box;
                padding: 10px 12px;
                border: 1px solid var(--border-color, #666);
                border-radius: 6px;
                background: var(--input-background, transparent);
                color: inherit;
                font: inherit;
            }

            .chancebook-item-count-filters {
                display: flex;
                flex-wrap: wrap;
                gap: 12px 20px;
                grid-column: 1 / -1;
            }

            .chancebook-item-count-filters label {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                cursor: pointer;
                font-size: 0.9rem;
            }

            .chancebook-item-count-sort {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 8px;
                white-space: nowrap;
            }

            .chancebook-item-count-sort select {
                max-width: 180px;
                padding: 9px 10px;
                border: 1px solid var(--border-color, #666);
                border-radius: 6px;
                background: var(--input-background, transparent);
                color: inherit;
                font: inherit;
            }

            .chancebook-item-count-summary {
                margin: 0 0 10px;
                font-size: 0.85rem;
                opacity: 0.75;
            }

            .chancebook-item-count-list {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            .chancebook-item-count-row {
                display: grid;
                grid-template-columns: 42px minmax(0, 1fr) auto;
                align-items: center;
                gap: 12px;
                min-height: 54px;
                padding: 7px 12px;
                border: 1px solid transparent;
                border-radius: 7px;
                color: inherit;
                text-decoration: none;
                transition: background 0.15s, border-color 0.15s;
            }

            .chancebook-item-count-row:hover {
                background: var(--hover-background, rgba(128, 128, 128, 0.12));
                border-color: var(--border-color, #666);
            }

            .chancebook-item-count-image-wrap {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 42px;
                height: 42px;
            }

            .chancebook-item-count-image-wrap img {
                display: block;
                max-width: 36px;
                max-height: 36px;
                object-fit: contain;
                image-rendering: pixelated;
            }

            .chancebook-item-count-name {
                min-width: 0;
                overflow-wrap: anywhere;
            }

            .chancebook-item-count-details {
                display: flex;
                flex-direction: column;
                align-items: flex-end;
                gap: 2px;
                white-space: nowrap;
                font-variant-numeric: tabular-nums;
            }

            .chancebook-item-count-details strong {
                font-size: 0.95rem;
            }

            .chancebook-item-count-details small {
                font-size: 0.78rem;
                opacity: 0.7;
            }

            .chancebook-item-count-empty {
                padding: 24px 12px;
                text-align: center;
                opacity: 0.7;
            }

            .chancebook-item-count-row[hidden] {
                display: none !important;
            }

            @media (max-width: 600px) {
                .chancebook-item-count-controls {
                    grid-template-columns: 1fr;
                }

                .chancebook-item-count-sort {
                    justify-content: flex-start;
                }

                .chancebook-item-count-filters {
                    flex-direction: column;
                    gap: 12px;
                }

                .chancebook-item-count-row {
                    grid-template-columns: 36px minmax(0, 1fr) auto;
                    gap: 9px;
                    padding: 7px 8px;
                }

                .chancebook-item-count-image-wrap {
                    width: 36px;
                    height: 36px;
                }

                .chancebook-item-count-image-wrap img {
                    max-width: 32px;
                    max-height: 32px;
                }
            }

            .chancebook-item-count-row.is-personal-item {
                background: rgba(34, 197, 94, 0.10);
                border-color: rgba(34, 197, 94, 0.3);
            }

            .chancebook-item-count-row.is-personal-item:hover {
                background: rgba(34, 197, 94, 0.18);
            }
        </style>

        <div class="chancebook-page chancebook-item-count-page">
            <div class="chancebook-profile-back">
                <a data-link href="/chancebook">← Chancebook</a>
            </div>

            <div class="chancebook-heading">
                <div>
                    <h1>Rolled Items</h1>
                    <p>How many participating chancers have rolled each item.</p>
                </div>
            </div>

            <div
                id="chancebook-rolled-items-status"
                class="chancebook-muted"
                role="status"
            >
                Loading rolled item statistics...
            </div>

            <div id="chancebook-rolled-items-content" hidden>
                <div class="chancebook-item-count-controls">
                    <input
                        id="chancebook-rolled-items-search"
                        class="chancebook-item-count-search"
                        type="search"
                        placeholder="Search items..."
                        aria-label="Search items"
                    >

                    <label class="chancebook-item-count-sort">
                        <span>Sort:</span>
                        <select id="chancebook-rolled-items-sort">
                            <option value="desc">Most to least</option>
                            <option value="asc">Least to most</option>
                        </select>
                    </label>

                    <div class="chancebook-item-count-filters">
                        <label>
                            <input
                                id="chancebook-rolled-items-hide-full"
                                type="checkbox"
                            >
                            Hide items rolled by 100% of players
                        </label>

                        <label>
                            <input
                                id="chancebook-rolled-items-only-zero"
                                type="checkbox"
                            >
                            Only show items rolled by 0 players
                        </label>
                        <label>
                            <input
                                id="chancebook-rolled-items-hide-itemsets"
                                type="checkbox"
                            >
                            Hide item sets
                        </label>

                        <label>
                            <input
                                id="chancebook-rolled-items-hide-flatpacks"
                                type="checkbox"
                            >
                            Hide flatpacks
                        </label>
                        
                        <label>
                            <input
                                id="chancebook-rolled-items-hide-poisoned"
                                type="checkbox"
                            >
                            Hide poisoned weapons
                        </label>

                        <label>
                            <input
                                id="chancebook-rolled-items-only-personal"
                                type="checkbox"
                            >
                            Only show items I've rolled
                        </label>

                        <label>
                            <input
                                id="chancebook-rolled-items-highlight-personal"
                                type="checkbox"
                            >
                            Highlight items I've rolled
                        </label>
                    </div>
                </div>

                <p
                    id="chancebook-rolled-items-summary"
                    class="chancebook-item-count-summary"
                ></p>

                <div
                    id="chancebook-rolled-items-list"
                    class="chancebook-item-count-list"
                ></div>
            </div>
        </div>
    `}async function re(){oe();const e=document.getElementById("app");if(!e)return;let a=!0;v=()=>{a=!1};const n=e.querySelector("#chancebook-rolled-items-status"),S=e.querySelector("#chancebook-rolled-items-content"),h=e.querySelector("#chancebook-rolled-items-search"),t=e.querySelector("#chancebook-rolled-items-sort"),s=e.querySelector("#chancebook-rolled-items-hide-full"),l=e.querySelector("#chancebook-rolled-items-only-zero"),b=e.querySelector("#chancebook-rolled-items-hide-itemsets"),k=e.querySelector("#chancebook-rolled-items-hide-flatpacks"),g=e.querySelector("#chancebook-rolled-items-hide-poisoned"),H=e.querySelector("#chancebook-rolled-items-summary"),d=e.querySelector("#chancebook-rolled-items-list"),f=e.querySelector("#chancebook-rolled-items-only-personal"),y=e.querySelector("#chancebook-rolled-items-highlight-personal"),i=W();h.value=i.search,t.value=i.sort,s.checked=i.hideFull,l.checked=i.onlyZero,b.checked=i.hideItemsets,k.checked=i.hideFlatpacks,g.checked=i.hidePoisoned,f.checked=i.onlyPersonal,y.checked=i.highlightPersonal;try{let c=function(){const E=h.value.trim().toLowerCase(),z=t.value,B=s.checked,_=l.checked,M=b.checked,Z=k.checked,U=g.checked,K=f.checked,T=y.checked;G({search:h.value,sort:t.value,hideFull:s.checked,onlyZero:l.checked,hideItemsets:b.checked,hideFlatpacks:k.checked,hidePoisoned:g.checked,onlyPersonal:f.checked,highlightPersonal:y.checked}),[...x].sort((o,m)=>{const p=Number(o.dataset.count),u=Number(m.dataset.count);return p!==u?z==="asc"?p-u:u-p:o.dataset.itemName.localeCompare(m.dataset.itemName)}).forEach(o=>{const m=Number(o.dataset.count),p=o.dataset.itemName.includes(E),u=C>0&&m>=C,D=m===0,q=O.has(Number(o.getAttribute("href").match(/[?&]id=(\d+)/)?.[1]));o.classList.toggle("is-personal-item",T&&q);const J=o.dataset.itemset==="true",Y=o.dataset.flatpack==="true",V=p&&!(B&&u)&&!(_&&!D)&&!(M&&J)&&!(Z&&Y)&&!(U&&o.dataset.poisoned==="true")&&(!K||q);o.hidden=!V,d.appendChild(o)}),ee(d);const P=x.filter(o=>!o.hidden).length;H.textContent=`Showing ${w(P)} of ${w(x.length)} items`;let r=d.querySelector(".chancebook-item-count-empty");P===0?r||(r=document.createElement("p"),r.className="chancebook-item-count-empty",r.textContent="No items match your filters.",d.appendChild(r)):r&&r.remove()};const[I,L]=await Promise.all([Q(),X()]);if(!a)return;const C=Number(L.contributorCount||0),O=new Set((Array.isArray(F.rolled)?F.rolled:[]).map(Number).filter(Number.isFinite)),j=te(I,L.rolledItemCounts,C);d.innerHTML=j;const x=[...d.querySelectorAll(".chancebook-item-count-row")],ae=x.map(E=>Number(E.getAttribute("href").match(/[?&]id=(\d+)/)?.[1]));h.addEventListener("input",c),t.addEventListener("change",c),s.addEventListener("change",c),l.addEventListener("change",c),b.addEventListener("change",c),k.addEventListener("change",c),g.addEventListener("change",c),f.addEventListener("change",c),y.addEventListener("change",c),c(),S.hidden=!1,n.hidden=!0}catch(I){if(!a)return;n.innerHTML=`
            <span class="chancebook-error">
                ${N(I.message||"Could not load rolled item statistics.")}
            </span>
        `}}function oe(){typeof v=="function"&&(v(),v=null)}export{se as default,re as init,oe as teardown};
