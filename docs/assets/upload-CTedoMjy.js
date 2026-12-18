import{s as y,a as S}from"./autoSync-DAc_Zx-t.js";import{c as v}from"./trackerSyncBridge-D4aG0LeZ.js";import"./questPoints-B1dBdpc5.js";import"./index-DC0YbNar.js";import"./client-f_0X-4lh.js";import"./config-BS53vI6F.js";function w(){const n=sessionStorage.getItem("uploadReturnPath");if(!n)return"/items";const o=n.split("?")[0].split("#")[0];return o==="/upload"||o==="/reupload"?"/items":n}function U(){return`
        <h1>Chanceman Tracker Setup</h1>

        <p><strong>Upload your chanceman_obtained.json and chanceman_rolled.json files.</strong></p>

        <p>Location:<br>
        C:\\Users\\[user]\\.runelite\\chanceman\\[osrs-account]\\chanceman_obtained.json<br>
        C:\\Users\\[user]\\.runelite\\chanceman\\[osrs-account]\\chanceman_rolled.json
        </p>

        <label>
            Obtained:<br>
            <input type="file" id="obtainedInput" accept=".json">
        </label>
        <br><br>

        <label>
            Rolled:<br>
            <input type="file" id="rolledInput" accept=".json">
        </label>

        <br><br>

        <label>
            <a href="https://runelite.net/plugin-hub/show/chanceman-tracker-runelite-sync" target="_blank" rel="noreferrer">Chanceman Tracker Sync blob</a>:<br>
            <textarea id="playerBlobInput" rows="10" placeholder="Paste the JSON blob from the Chanceman Tracker Sync plugin"></textarea>
        </label>
        <br><br>

        <div class="form-actions">
            <button id="saveBtn" title="Save & Continue">Save & Continue</button>
            <span id="formLoading" class="form-loading" aria-live="polite">
                <span class="spinner" aria-hidden="true"></span>
                <span>Processing files...</span>
            </span>
        </div>

        <p id="status"></p>
    `}let u=null;function q(){I();const n=document.getElementById("app");if(!n)return;const o=n.querySelector("#rolledInput"),d=n.querySelector("#obtainedInput"),s=n.querySelector("#playerBlobInput"),l=n.querySelector("#status"),p=n.querySelector("#formLoading"),b=n.querySelector("#saveBtn");if(!o||!d||!s||!l||!p||!b)return;const g=[o,d,s,b],i=(t,e)=>{n.classList.toggle("upload-busy",t),p.classList.toggle("active",t),g.forEach(r=>{r.disabled=t}),e!==void 0&&(l.textContent=e)},m=()=>{l.textContent="Saved! Redirecting...";const t=w();sessionStorage.removeItem("uploadReturnPath"),history.pushState(null,"",t),window.dispatchEvent(new PopStateEvent("popstate"))},f=async t=>{const{rolled:e,obtained:r,playerBlobText:a}=t;await y({rolled:e,obtained:r,playerBlobInput:s,playerBlobText:a,setStatus:c=>{l.textContent=c}}),await S()},h=async t=>{if(t.target.id!=="saveBtn")return;const e=o.files[0],r=d.files[0];try{i(!0,"Reading files..."),await new Promise(requestAnimationFrame);let a;e&&(a=JSON.parse(await e.text()));let c;r&&(c=JSON.parse(await r.text())),await f({rolled:a,obtained:c}),m()}catch(a){console.error(a),l.textContent=a.message||"Error reading files!"}finally{i(!1)}};document.addEventListener("click",h),u=()=>{document.removeEventListener("click",h)},(async()=>{try{if(!await v({currentUrl:window.location.href,onImport:async e=>{i(!0,"Importing tracker data..."),await new Promise(requestAnimationFrame),s.value=e.playerBlobText,await f({rolled:e.chancemanRolled,obtained:e.chancemanObtained,playerBlobText:e.playerBlobText})},onLocalImportSuccess:({sanitizedUrl:e})=>{history.replaceState(null,"",e),m()},onAckFailure:(e,r)=>{console.warn("Tracker bridge ack failed after successful local import.",{error:e,bridgeUrl:r.bridgeUrl})}}))return}catch(t){console.error(t),l.textContent=t.message||"Error importing tracker data!",i(!1)}})()}function I(){typeof u=="function"&&u(),u=null}export{U as default,q as init,I as teardown};
