import{f as i,c as S,d as k,e as y,a as j,p as w,N as g,g as O,h as b,j as I}from"./index-Dsomm_CS.js";const R=new Set(["runecraft","construction","herblore","magic","agility","thieving","crafting","fletching","hunter","mining","smithing","fishing","cooking","firemaking","woodcutting","farming","sailing"]),L=new Set(["Commander Zilyana","General Graardor","K'ril Tsutsaroth","Balfrug Kreeyath","Bree","Growler","Sergeant Grimspike","Sergeant Steelwill","Sergeant Strongstack","Starlight","Tstanon Karlak","Zakl'n Gritch","Kree'arra","Flight Kilisa","Flockleader Geerin","Wingman Skree"]);async function G(){const t=i.obtained,a=i.rolled;if(!t||!a)return"<h1>Please upload your files on the Upload page first.</h1>";const o=new URLSearchParams(window.location.search).get("id");if(!o)return"<h1>No item selected</h1>";await i.ensureItemsLoaded();const d=i.items,n=d.find(r=>r.id==o);if(!n||S(n))return"<h1>Item not found</h1>";const h=await N(n,n.sources),e=P(n.processable,d);return`
            <h1>${n.name}</h1>

            <div class="item-header">
                <img src="/images/${n.image}" style="margin: 1rem" />
                <a href="https://oldschool.runescape.wiki/w/${n.name}" target="_blank">
                    <img src="/images/wiki.png" style="width: 32px" />
                </a>
            </div>

            <h2>Where to get it</h2>
        ${h}

        <h2>Processable into:</h2>
        ${e}
    `}async function N(t,a={}){const s=["drops","other","shops","spawns"],o=[];for(const d of s)o.push(`
            <div class="source-section">
                <h3>${v(d)}</h3>
                ${await C(d,a[d],t)}
            </div>
        `);return o.join("")}function v(t){return t.charAt(0).toUpperCase()+t.slice(1)}async function C(t,a,s){if(!a||Object.keys(a).length===0)return"<p><em>No data.</em></p>";const o=new URLSearchParams(window.location.search),d=Number(o.get("id"));if(t==="drops"){const n=[];for(const[e,r]of Object.entries(a)){const l=i.filters?.isSlayerLocked&&k(s,e,r);if(y(e,i)){n.push({name:e,data:r,obtainable:!1});continue}const c=!l&&await j(e,i);n.push({name:e,data:r,obtainable:c})}return n.sort((e,r)=>{if(e.obtainable!==r.obtainable)return e.obtainable?-1:1;const l=w(e.data.droprate),c=w(r.data.droprate);return c!==l?c-l:e.name.localeCompare(r.name)}),`
            <table class="osrs-table">
                <tr>
                    <th class="item-drop-wiki-column">Wiki</th>
                    <th>Source</th>
                    <th>Droprate</th>
                    <th>Obtainable?</th>
                </tr>
                ${n.map(({name:e,data:r,obtainable:l})=>{const c=g[e]?.note,$=c?` <span class="clue-step-info quest-info source-info"
            tabindex="0"
            aria-label="Source information"
            title="${m(c)}">i</span>`:"";return`
                <tr>
                    <td class="item-drop-wiki-column">
                        <a href="${g[e]?.wiki||"#"}"
                        target="_blank"
                        rel="noreferrer">
                            <img src="/images/wiki.png" alt="Wiki"
                                style="width: 32px">
                        </a>
                    </td>
                    <td>
                        <a href="/npcs?npcSearch=${encodeURIComponent(e)}">
                            ${m(e)}
                        </a>${B(e)}${$}
                    </td>
                    <td>${r.droprate}</td>
                    <td>${l?p():f()}</td>
                </tr>
            `}).join("")}
            </table>
        `}if(t==="other"){const n=[];for(const[h,e]of Object.entries(a)){const{notes:r,rule:l}=e,c=O(e,i)?!1:await b(l,i);n.push(`
                <tr>
                    <td>${h}</td>
                    <td>${r||""}</td>
                    <td>${c?p():f()}</td>
                </tr>
            `)}return`
            <table class="osrs-table">
                <tr>
                    <th>How</th>
                    <th>Notes</th>
                    <th>Obtainable?</th>
                </tr>
                ${n.join("")}
            </table>
        `}if(t==="shops"){const n=[];for(const[h,e]of Object.entries(a)){let r=!1;i.rolled.includes(d)&&(typeof e=="string"?r=await b(e,i):typeof e=="object"&&(r=await b(e,i))),n.push(`
                <tr>
                    <td>${u(e)}</td>
                    <td>${r?p():f()}</td>
                </tr>
            `)}return`
            <table class="osrs-table">
                <tr><th>Requirement</th><th>Obtainable?</th></tr>
                ${n.join("")}
            </table>
        `}if(t==="spawns"){const n=[],h=new Set((i.rolled||[]).map(Number));for(const[e,r]of Object.entries(a)){const c=h.has(Number(s.id))||await I(r,i);n.push(`
                <tr>
                    <td>${u(r)}</td>
                    <td>${c?p():f()}</td>
                </tr>
            `)}return`
            <table class="osrs-table">
                <tr><th>Requirement</th><th>Obtainable?</th></tr>
                ${n.join("")}
            </table>
        `}}function P(t={},a){return!t||Object.keys(t).length===0?"<p><em>Not processable.</em></p>":`
        <table class="osrs-table">
            <tr><th>Creates</th><th>Ingredients</th></tr>
            ${Object.entries(t).map(([s,o])=>{const d=a.find(e=>e.id==s),h=o.split(",").map(e=>{const r=a.find(l=>l.id==e);return r?`<a onclick="navigate('/item?id=${e}')">${r.name}</a>`:e}).join(", ");return`
                    <tr>
                        <td><a onclick="navigate('/item?id=${s}')">${d.name}</a></td>
                        <td>${h}</td>
                    </tr>
                `}).join("")}
        </table>
    `}function p(){return'<span class="obtainable yes">✔</span>'}function f(){return'<span class="obtainable no">✘</span>'}function u(t){return t?typeof t=="string"?t:t.skill&&t.level!=null?`${t.skill} level ${t.level}`:t.any?"Any: "+t.any.map(a=>typeof a=="object"?u(a):a).join(", "):t.all?"All: "+t.all.map(a=>typeof a=="object"?u(a):a).join(", "):t.has!==void 0?`Has item ${t.has}`:JSON.stringify(t):""}function B(t){if(L.has(t))return"";const a=[...new Set((g[t]?.skill||[]).map(s=>s.toLowerCase()).filter(s=>R.has(s)))];return a.length?`
        <span class="skilling-drop-icons">
            ${a.map((s,o)=>`
                ${o>0?'<span class="skilling-drop-separator">/</span>':""}
                <img
                    src="/images/skills/${encodeURIComponent(s)}.png"
                    alt="${m(s)}"
                    title="${m(s.charAt(0).toUpperCase()+s.slice(1))}"
                    class="skilling-drop-icon"
                >
            `).join("")}
        </span>
    `:""}function m(t){return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}export{G as default};
