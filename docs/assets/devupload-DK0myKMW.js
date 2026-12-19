import{s as I,a as x}from"./autoSync-CSNlLcC6.js";import{c as C}from"./trackerSyncBridge-D4aG0LeZ.js";import"./questPoints-B1dBdpc5.js";import"./index-kBckwMpj.js";import"./client-CBgpEuEC.js";import"./config-BS53vI6F.js";function k(){const t=sessionStorage.getItem("uploadReturnPath");if(!t)return"/items";const n=t.split("?")[0].split("#")[0];return n==="/upload"||n==="/reupload"?"/items":t}function F(t){let n=t.trim();if(!n)throw new Error("The playerblob file is empty.");let s=0;for(;typeof n=="string"&&s<3;)n=JSON.parse(n),s++;if(!n||typeof n!="object"||Array.isArray(n))throw new Error("The file does not contain a valid playerblob JSON object.");return JSON.stringify(n)}function j(){return`
        <h1>Reupload (dev)</h1>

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

        <button type="button" id="playerBlobFileBtn">
            Upload playerblob.json
        </button>
        <input
            type="file"
            id="playerBlobFileInput"
            accept=".json,application/json"
            hidden
        >

        <br><br>

        <label>
            Chanceman Tracker Sync blob:<br>
            <textarea id="playerBlobInput" rows="10" placeholder="JSON blob"></textarea>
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
    `}let u=null;function J(){P();const t=document.getElementById("app");if(!t)return;const n=t.querySelector("#rolledInput"),s=t.querySelector("#obtainedInput"),p=t.querySelector("#playerBlobInput"),l=t.querySelector("#playerBlobFileInput"),b=t.querySelector("#playerBlobFileBtn"),a=t.querySelector("#status"),y=t.querySelector("#formLoading"),f=t.querySelector("#saveBtn");if(!n||!s||!p||!l||!b||!a||!y||!f)return;const w=[n,s,p,l,b,f],c=(r,e)=>{t.classList.toggle("upload-busy",r),y.classList.toggle("active",r),w.forEach(o=>{o.disabled=r}),e!==void 0&&(a.textContent=e)},m=()=>{a.textContent="Saved! Redirecting...";const r=k();sessionStorage.removeItem("uploadReturnPath"),history.pushState(null,"",r),window.dispatchEvent(new PopStateEvent("popstate"))},g=async r=>{const{rolled:e,obtained:o,playerBlobText:d}=r;await I({rolled:e,obtained:o,playerBlobInput:p,playerBlobText:d,setStatus:i=>{a.textContent=i}}),await x()},B=()=>{l.click()},h=async()=>{const r=l.files?.[0];if(r)try{c(!0,"Reading and repairing playerblob..."),await new Promise(requestAnimationFrame);const e=await r.text(),o=F(e);p.value=o,a.textContent="Playerblob successfully loaded and repaired! Click Save & Continue when ready."}catch(e){console.error("Playerblob import failed:",e),a.textContent=e instanceof SyntaxError?"Could not repair the playerblob. The file does not contain valid JSON.":e.message||"Error reading playerblob file!"}finally{l.value="",c(!1)}},S=async r=>{const e=r.target;if(e.closest("#playerBlobFileBtn")){B();return}if(!e.closest("#saveBtn"))return;const o=n.files[0],d=s.files[0];try{c(!0,"Reading files..."),await new Promise(requestAnimationFrame);let i;o&&(i=JSON.parse(await o.text()));let v;d&&(v=JSON.parse(await d.text())),await g({rolled:i,obtained:v}),m()}catch(i){console.error(i),a.textContent=i.message||"Error reading files!"}finally{c(!1)}};document.addEventListener("click",S),l.addEventListener("change",h),u=()=>{document.removeEventListener("click",S),l.removeEventListener("change",h)},(async()=>{try{if(!await C({currentUrl:window.location.href,onImport:async e=>{c(!0,"Importing tracker data..."),await new Promise(requestAnimationFrame),p.value=e.playerBlobText,await g({rolled:e.chancemanRolled,obtained:e.chancemanObtained,playerBlobText:e.playerBlobText})},onLocalImportSuccess:({sanitizedUrl:e})=>{history.replaceState(null,"",e),m()},onAckFailure:(e,o)=>{console.warn("Tracker bridge ack failed after successful local import.",{error:e,bridgeUrl:o.bridgeUrl})}}))return}catch(r){console.error(r),a.textContent=r.message||"Error importing tracker data!",c(!1)}})()}function P(){typeof u=="function"&&u(),u=null}export{j as default,J as init,P as teardown};
