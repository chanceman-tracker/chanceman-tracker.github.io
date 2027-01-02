
import { saveImportedTrackerState } from "./playerImportHelpers.js";
import { consumeTrackerSyncBridgeImport } from "./trackerSyncBridge.js";
import { syncChancebookContribution } from "../pages/chancebook/autoSync.js";

function getReturnPath() {
    const stored = sessionStorage.getItem("uploadReturnPath");
    if (!stored) return "/items";
    const normalized = stored.split("?")[0].split("#")[0];
    if (normalized === "/upload" || normalized === "/reupload") {
        return "/items";
    }
    return stored;
}

// Handles both normal JSON and JSON encoded as a string.
function normalizePlayerBlobText(text) {
    let parsed = text.trim();

    if (!parsed) {
        throw new Error("The playerblob file is empty.");
    }

    // Decode JSON strings until we reach the actual JSON object.
    let attempts = 0;

    while (typeof parsed === "string" && attempts < 3) {
        parsed = JSON.parse(parsed);
        attempts++;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("The file does not contain a valid playerblob JSON object.");
    }

    // Return compact, ordinary JSON without unnecessary escaping.
    return JSON.stringify(parsed);
}

export default function UploadPage() {
    return `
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
    `;
}

let teardownUploadHandlers = null;

export function init() {
    teardown();

    const app = document.getElementById("app");
    if (!app) return;

    const rolledInput = app.querySelector("#rolledInput");
    const obtainedInput = app.querySelector("#obtainedInput");
    const playerBlobInput = app.querySelector("#playerBlobInput");
    const playerBlobFileInput = app.querySelector("#playerBlobFileInput");
    const playerBlobFileBtn = app.querySelector("#playerBlobFileBtn");
    const status = app.querySelector("#status");
    const loading = app.querySelector("#formLoading");
    const saveBtn = app.querySelector("#saveBtn");

    if (
        !rolledInput ||
        !obtainedInput ||
        !playerBlobInput ||
        !playerBlobFileInput ||
        !playerBlobFileBtn ||
        !status ||
        !loading ||
        !saveBtn
    ) {
        return;
    }

    const inputs = [
        rolledInput,
        obtainedInput,
        playerBlobInput,
        playerBlobFileInput,
        playerBlobFileBtn,
        saveBtn
    ];

    const setBusy = (isBusy, message) => {
        app.classList.toggle("upload-busy", isBusy);
        loading.classList.toggle("active", isBusy);

        inputs.forEach((input) => {
            input.disabled = isBusy;
        });

        if (message !== undefined) {
            status.textContent = message;
        }
    };

    const finishImport = () => {
        status.textContent = "Saved! Redirecting...";
        const returnPath = getReturnPath();
        sessionStorage.removeItem("uploadReturnPath");
        history.pushState(null, "", returnPath);
        window.dispatchEvent(new PopStateEvent("popstate"));
    };

    const saveTrackerState = async (options) => {
        const {
            rolled,
            obtained,
            playerBlobText
        } = options;

        await saveImportedTrackerState({
            rolled,
            obtained,
            playerBlobInput,
            playerBlobText,
            setStatus: (message) => {
                status.textContent = message;
            }
        });

        // Update Chancebook after the local tracker data has been saved.
        await syncChancebookContribution();
    };

    // Open the file picker.
    const onPlayerBlobFileClick = () => {
        playerBlobFileInput.click();
    };

    // Read and repair an uploaded playerblob.json.
    const onPlayerBlobFileChange = async () => {
        const file = playerBlobFileInput.files?.[0];
        if (!file) return;

        try {
            setBusy(true, "Reading and repairing playerblob...");

            await new Promise(requestAnimationFrame);

            const rawText = await file.text();
            const normalizedText = normalizePlayerBlobText(rawText);

            // Put the repaired JSON into the existing text area.
            playerBlobInput.value = normalizedText;

            status.textContent =
                "Playerblob successfully loaded and repaired! Click Save & Continue when ready.";

        } catch (err) {
            console.error("Playerblob import failed:", err);

            status.textContent =
                err instanceof SyntaxError
                    ? "Could not repair the playerblob. The file does not contain valid JSON."
                    : err.message || "Error reading playerblob file!";
        } finally {
            playerBlobFileInput.value = "";
            setBusy(false);
        }
    };

    const onUploadClick = async (event) => {
        const target = event.target;

        if (target.closest("#playerBlobFileBtn")) {
            onPlayerBlobFileClick();
            return;
        }

        if (!target.closest("#saveBtn")) return;

        const rolledFile = rolledInput.files[0];
        const obtainedFile = obtainedInput.files[0];

        try {
            setBusy(true, "Reading files...");
            await new Promise(requestAnimationFrame);

            let rolled;
            if (rolledFile) {
                rolled = JSON.parse(await rolledFile.text());
            }

            let obtained;
            if (obtainedFile) {
                obtained = JSON.parse(await obtainedFile.text());
            }

            await saveTrackerState({
                rolled,
                obtained
            });

            finishImport();

        } catch (err) {
            console.error(err);
            status.textContent = err.message || "Error reading files!";
        } finally {
            setBusy(false);
        }
    };

    document.addEventListener("click", onUploadClick);
    playerBlobFileInput.addEventListener("change", onPlayerBlobFileChange);

    teardownUploadHandlers = () => {
        document.removeEventListener("click", onUploadClick);
        playerBlobFileInput.removeEventListener("change", onPlayerBlobFileChange);
    };

    // Existing RuneLite bridge import.
    void (async () => {
        try {
            const bridgeImport = await consumeTrackerSyncBridgeImport({
                currentUrl: window.location.href,

                onImport: async (importData) => {
                    setBusy(true, "Importing tracker data...");
                    await new Promise(requestAnimationFrame);

                    playerBlobInput.value = importData.playerBlobText;

                    await saveTrackerState({
                        rolled: importData.chancemanRolled,
                        obtained: importData.chancemanObtained,
                        playerBlobText: importData.playerBlobText
                    });
                },

                onLocalImportSuccess: ({ sanitizedUrl }) => {
                    history.replaceState(null, "", sanitizedUrl);
                    finishImport();
                },

                onAckFailure: (error, bridgeImportState) => {
                    console.warn(
                        "Tracker bridge ack failed after successful local import.",
                        {
                            error,
                            bridgeUrl: bridgeImportState.bridgeUrl
                        }
                    );
                }
            });

            if (!bridgeImport) {
                return;
            }

        } catch (err) {
            console.error(err);
            status.textContent = err.message || "Error importing tracker data!";
            setBusy(false);
        }
    })();
}

export function teardown() {
    if (typeof teardownUploadHandlers === "function") {
        teardownUploadHandlers();
    }

    teardownUploadHandlers = null;
}
