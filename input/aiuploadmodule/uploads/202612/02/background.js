
"use strict";

// ============================================================
// GEMINI BACKGROUND SERVICE WORKER
// HTTP bridge + Windows native host
// ============================================================

const NATIVE_HOST = "com.ai_control_center.gemini_helper";
const GEMINI_BRIDGE_URL = "http://127.0.0.1:3004";

console.log("[GEMINI BACKGROUND] Service worker loaded.");
console.log("[GEMINI BACKGROUND] Native host:", NATIVE_HOST);
console.log("[GEMINI BACKGROUND] Bridge URL:", GEMINI_BRIDGE_URL);

// ============================================================
// HTTP BRIDGE HELPERS
// ============================================================

async function geminiBridgeFetch(endpoint, options = {}) {
    const url = `${GEMINI_BRIDGE_URL}${endpoint}`;

    console.log("[GEMINI BACKGROUND] HTTP REQUEST:", {
        url,
        method: options.method || "GET",
        body: options.body || null
    });

    const response = await fetch(url, {
        cache: "no-store",
        ...options
    });

    const text = await response.text();

    console.log("[GEMINI BACKGROUND] HTTP RESPONSE:", {
        endpoint,
        status: response.status,
        body: text
    });

    if (!response.ok) {
        throw new Error(
            `${endpoint} returned HTTP ${response.status}: ${text}`
        );
    }

    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

async function geminiBridgeNext() {
    return geminiBridgeFetch("/next", {
        method: "GET",
        headers: {
            Accept: "application/json"
        }
    });
}

async function geminiBridgeComplete(id, response, error = null) {
    const payload = error
        ? { id, error: String(error) }
        : { id, response: String(response ?? "") };

    return geminiBridgeFetch("/complete", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });
}

async function geminiBridgeLog(message, details = {}) {
    return geminiBridgeFetch("/log", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            message,
            details,
            timestamp: new Date().toISOString(),
            source: "gemini-background"
        })
    });
}

async function geminiBridgeStatus() {
    return geminiBridgeFetch("/status", {
        method: "GET",
        headers: {
            Accept: "application/json"
        }
    });
}

// ============================================================
// CONTENT SCRIPT -> BACKGROUND MESSAGE ROUTER
// ============================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const senderInfo = {
        tabId: sender.tab?.id ?? null,
        url: sender.tab?.url ?? null,
        frameId: sender.frameId ?? null
    };

    console.log("[GEMINI BACKGROUND] MESSAGE RECEIVED:", {
        message,
        sender: senderInfo
    });

    // Bridge message types.
    if (message?.type?.startsWith("GEMINI_BRIDGE_")) {
        (async () => {
            try {
                let result;

                switch (message.type) {
                    case "GEMINI_BRIDGE_NEXT":
                        result = await geminiBridgeNext();
                        break;

                    case "GEMINI_BRIDGE_COMPLETE":
                        result = await geminiBridgeComplete(
                            message.id,
                            message.response ?? "",
                            message.error ?? null
                        );
                        break;

                    case "GEMINI_BRIDGE_LOG":
                        result = await geminiBridgeLog(
                            message.message,
                            message.details ?? {}
                        );
                        break;

                    case "GEMINI_BRIDGE_STATUS":
                        result = await geminiBridgeStatus();
                        break;

                    default:
                        throw new Error(
                            `Unknown bridge message: ${message.type}`
                        );
                }

                console.log(
                    "[GEMINI BACKGROUND] BRIDGE MESSAGE SUCCESS:",
                    message.type,
                    result
                );

                sendResponse({
                    success: true,
                    result
                });

            } catch (error) {
                console.error(
                    "[GEMINI BACKGROUND] BRIDGE MESSAGE FAILED:",
                    message.type,
                    error
                );

                sendResponse({
                    success: false,
                    error: error.message || String(error)
                });
            }
        })();

        return true;
    }

    // Existing sign-in/native-host messages.
    if (message?.action === "TEST_BACKGROUND_WORKER") {
        sendResponse(testBackgroundWorker());
        return false;
    }

    if (message?.action === "TEST_NATIVE_HOST_CONNECTION") {
        startGeminiWindowsAutomation(sendResponse);
        return true;
    }

    if (message?.action === "GEMINI_WINDOWS_SELECTED") {
        focusGeminiThenLaunchNativeHost(sender, sendResponse);
        return true;
    }

    console.warn(
        "[GEMINI BACKGROUND] Unhandled message:",
        message
    );

    return false;
});

console.log("[GEMINI BACKGROUND] Message router registered.");

// ============================================================
// BACKGROUND TEST
// ============================================================

function testBackgroundWorker() {
    console.log("[GEMINI BACKGROUND TEST] Worker execution confirmed.");

    return {
        success: true,
        message: "Background worker is running."
    };
}

// ============================================================
// FOCUS GEMINI TAB AND WINDOW
// ============================================================

async function focusGeminiThenLaunchNativeHost(sender, sendResponse) {
    try {
        const tab = sender.tab;

        if (
            !tab ||
            typeof tab.id !== "number" ||
            typeof tab.windowId !== "number"
        ) {
            sendResponse({
                success: false,
                error: "Gemini sender tab information unavailable."
            });
            return;
        }

        console.log("[GEMINI BACKGROUND] Activating Gemini tab:", tab.id);

        await chrome.tabs.update(tab.id, { active: true });

        console.log("[GEMINI BACKGROUND] Focusing window:", tab.windowId);

        await chrome.windows.update(tab.windowId, { focused: true });

        console.log(
            "[GEMINI BACKGROUND] Focus sequence complete. Launching native host."
        );

        startGeminiWindowsAutomation(sendResponse);

    } catch (error) {
        console.error("[GEMINI BACKGROUND] Focus failed:", error);

        sendResponse({
            success: false,
            error: "Gemini focus failed: " + error.message
        });
    }
}

// ============================================================
// NATIVE HOST AUTOMATION
// ============================================================

function startGeminiWindowsAutomation(sendResponse) {
    console.log("[GEMINI BACKGROUND] Connecting native host:", NATIVE_HOST);

    let port;
    let responseSent = false;

    function respond(data) {
        if (responseSent) return;
        responseSent = true;

        console.log("[GEMINI BACKGROUND] Native host result:", data);

        if (sendResponse) {
            sendResponse(data);
        }
    }

    try {
        port = chrome.runtime.connectNative(NATIVE_HOST);

        port.onMessage.addListener(message => {
            console.log("[GEMINI BACKGROUND] Native host response:", message);

            respond({
                success: message.success === true,
                response: message
            });
        });

        port.onDisconnect.addListener(() => {
            const error = chrome.runtime.lastError;

            if (error) {
                console.error(
                    "[GEMINI BACKGROUND] Native host disconnected:",
                    error.message
                );

                respond({
                    success: false,
                    error: error.message
                });
            } else {
                console.log(
                    "[GEMINI BACKGROUND] Native host disconnected normally."
                );
            }
        });

        const request = {
            action: "RUN_GEMINI_PYTHON_HELPER",
            source: "gemini-content-script",
            event: "WINDOWS_HELLO_SELECTED"
        };

        console.log("[GEMINI BACKGROUND] Native host request:", request);

        port.postMessage(request);

    } catch (error) {
        console.error("[GEMINI BACKGROUND] Native host launch error:", error);

        respond({
            success: false,
            error: error.message || String(error)
        });
    }
}
