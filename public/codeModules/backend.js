import {state} from "./state.js"
import {setChatSendLocked} from "./chat.js"

const backendUrl = "https://the-tavern-backend.onrender.com";
const recoveryDelays = [2000, 4000, 8000, 16000];

// All callers share one recovery sequence. This prevents a burst of failed
// requests from creating a separate, endless /health polling loop per request.
let serverRecoveryPromise = null;

export async function fetchWithTimeout(url, options, timeout = 5000) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timeoutId);
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export function waitForServer() {
    if (serverRecoveryPromise) {
        return serverRecoveryPromise;
    }

    const popup = document.getElementById("loading-popup");
    if (popup) popup.hidden = false;

    serverRecoveryPromise = (async () => {
        let lastError;

        try {
            for (let attempt = 0; attempt <= recoveryDelays.length; attempt++) {
                let healthResponse;

                try {
                    healthResponse = await fetchWithTimeout(
                        `${backendUrl}/health`,
                        { method: "GET" }
                    );
                } catch (error) {
                    // Network/CORS failures and timeouts may be temporary.
                    lastError = error;
                }

                if (healthResponse) {
                    if (healthResponse.ok) {
                        return;
                    }

                    // Client errors other than rate limiting will not be
                    // fixed by waiting, so fail immediately instead of polling.
                    if (healthResponse.status !== 429 && healthResponse.status < 500) {
                        throw new Error(`Backend health check failed (${healthResponse.status}).`);
                    }

                    lastError = new Error(
                        `Backend health check returned ${healthResponse.status}.`
                    );
                }

                if (attempt < recoveryDelays.length) {
                    await delay(recoveryDelays[attempt]);
                }
            }

            throw new Error(
                "The backend did not become available after several attempts.",
                { cause: lastError }
            );
        } finally {
            if (popup) popup.hidden = true;
        }
    })().finally(() => {
        // Clear the shared promise on both success and failure so a later,
        // deliberate request can attempt recovery again.
        serverRecoveryPromise = null;
    });

    return serverRecoveryPromise;
}

export async function fetchServer(endpoint, postData) {
    if (!state.firebaseUser) {
        throw new Error("A signed-in Firebase user is required for backend requests.");
    }

    const link = `${backendUrl}/${endpoint}`;

    async function makeRequest(forceRefresh = false) {
        const token = await state.firebaseUser.getIdToken(forceRefresh);
        const headers = {
            Authorization: `Bearer ${token}`
        };

        if (postData !== undefined) {
            headers["Content-Type"] = "application/json";
        }

        const options = {
            method: postData !== undefined ? "POST" : "GET",
            headers,
            ...(postData !== undefined && { body: JSON.stringify(postData) })
        };

        return await fetchWithTimeout(link, options);
    }

    let response;

    try {
        response = await makeRequest(false);
    } catch (error) {
        // Fetch rejects for network/CORS failures and timeouts. Wait for the
        // backend once, then retry this request once; never retry indefinitely.
        await waitForServer();
        response = await makeRequest(false);
    }

    // If the token was stale, refresh it once and retry.
    if (response.status === 401) {
        response = await makeRequest(true);
    }

    if (response.status === 401) {
        throw new Error("Backend request denied (401): authentication failed.");
    }

    if (response.status === 403) {
        throw new Error("Backend request denied (403): insufficient permissions.");
    }

    if (!response.ok) {
        throw new Error(`Backend request failed (${response.status}).`);
    }

    if (endpoint === "checkMessage") {
        setChatSendLocked(postData.conv, false);
    }

    return await response.json();
}
