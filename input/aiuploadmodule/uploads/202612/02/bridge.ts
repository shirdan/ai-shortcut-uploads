
import http from "http";
import { randomUUID } from "crypto";
import { appendFile } from "fs/promises";
import path from "path";

// ============================================================
// CONFIGURATION
// ============================================================

const HOST = "127.0.0.1";
const PORT = 3004;

const REQUEST_TIMEOUT = 180000;
const MAX_BODY_SIZE = 2 * 1024 * 1024;

const LOG_FILE = path.join(
  process.cwd(),
  "gemini-bridge.log"
);

// ============================================================
// TYPES
// ============================================================

interface BridgeRequest {
  id: string;
  prompt: string;
  resolve: (response: string) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

interface PendingRequest {
  id: string;
  prompt: string;
}

interface RequestBody {
  id?: string;
  prompt?: string;
  response?: string;
  error?: string;
  message?: string;
  details?: unknown;
}

// ============================================================
// STATE
// ============================================================

const pending: BridgeRequest[] = [];
const active = new Map<string, BridgeRequest>();

let server: http.Server | null = null;

// ============================================================
// HTTP RESPONSE
// ============================================================

function sendJson(
  res: http.ServerResponse,
  status: number,
  data: unknown
) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });

  res.end(JSON.stringify(data));
}

// ============================================================
// DIAGNOSTIC LOGGING
// ============================================================

async function bridgeLog(
  message: string,
  details: Record<string, unknown> = {}
) {
  const entry = {
    timestamp: new Date().toISOString(),
    message,
    details
  };

  console.log(
    "[GEMINI BRIDGE]",
    entry.timestamp,
    message,
    details
  );

  try {
    await appendFile(
      LOG_FILE,
      JSON.stringify(entry) + "\n",
      "utf8"
    );
  } catch (error) {
    console.error(
      "[GEMINI BRIDGE] Log write error:",
      error
    );
  }
}

// ============================================================
// READ REQUEST BODY
// ============================================================

function readBody(
  req: http.IncomingMessage
): Promise<RequestBody> {
  return new Promise((resolve, reject) => {
    let body = "";
    let rejected = false;

    req.on("data", chunk => {
      if (rejected) return;

      body += chunk.toString();

      if (
        Buffer.byteLength(body, "utf8") >
        MAX_BODY_SIZE
      ) {
        rejected = true;

        reject(
          new Error("Request body too large")
        );

        req.resume();
      }
    });

    req.on("end", () => {
      if (rejected) return;

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });

    req.on("error", error => {
      if (!rejected) reject(error);
    });
  });
}

// ============================================================
// GET NEXT PROMPT
// ============================================================

function getNextPrompt(): PendingRequest | null {
  const request = pending.shift();

  if (!request) {
    return null;
  }

  active.set(request.id, request);

  return {
    id: request.id,
    prompt: request.prompt
  };
}

// ============================================================
// COMPLETE REQUEST
// ============================================================

function completeRequest(
  id: string,
  response: string,
  error?: string
): boolean {
  const request = active.get(id);

  if (!request) {
    return false;
  }

  active.delete(id);

  clearTimeout(request.timer);

  if (error) {
    request.reject(new Error(error));
  } else {
    request.resolve(response);
  }

  console.log(
    "[GEMINI BRIDGE] Completed:",
    id
  );

  return true;
}

// ============================================================
// HTTP ROUTER
// ============================================================

async function handleRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse
) {
  const method = req.method || "";
  const url = req.url || "";

  // ----------------------------------------------------------
  // CORS PREFLIGHT
  // ----------------------------------------------------------

  if (method === "OPTIONS") {
    sendJson(res, 200, {
      success: true,
      diagnostic: "CORS preflight received"
    });

    return;
  }

  // ----------------------------------------------------------
  // GET /next
  // Content script polls for a queued prompt
  // ----------------------------------------------------------

  if (
    method === "GET" &&
    url === "/next"
  ) {
    await bridgeLog(
      "EXTENSION POLL RECEIVED",
      {
        pending: pending.length,
        active: active.size,
        source: "GET /next"
      }
    );

    const job = getNextPrompt();

    if (job) {
      await bridgeLog(
        "PROMPT DELIVERED TO CONTENT SCRIPT",
        {
          id: job.id,
          prompt: job.prompt,
          promptLength: job.prompt.length,
          pending: pending.length,
          active: active.size,
          source: "GET /next"
        }
      );

      sendJson(res, 200, {
        job
      });

      return;
    }

    await bridgeLog(
      "NO PROMPT AVAILABLE",
      {
        pending: pending.length,
        active: active.size
      }
    );

    sendJson(res, 200, {
      job: null
    });

    return;
  }

  // ----------------------------------------------------------
  // POST /complete
  // Content script returns result or diagnostic error
  // ----------------------------------------------------------

  if (
    method === "POST" &&
    url === "/complete"
  ) {
    try {
      const data = await readBody(req);

      await bridgeLog(
        "POST /complete RECEIVED",
        {
          id: data.id,
          responseLength: data.response?.length,
          error: data.error
        }
      );

      if (
        typeof data.id !== "string" ||
        (
          typeof data.response !== "string" &&
          typeof data.error !== "string"
        )
      ) {
        sendJson(res, 400, {
          error: "Invalid request"
        });

        return;
      }

      const success = completeRequest(
        data.id,
        data.response || "",
        data.error
      );

      await bridgeLog(
        success
          ? "EXTENSION COMPLETED REQUEST"
          : "UNKNOWN OR EXPIRED REQUEST",
        {
          id: data.id,
          success,
          error: data.error
        }
      );

      sendJson(
        res,
        success ? 200 : 404,
        {
          success
        }
      );

    } catch (error) {
      await bridgeLog(
        "POST /complete ERROR",
        {
          error: String(error)
        }
      );

      sendJson(res, 400, {
        error: String(error)
      });
    }

    return;
  }

  // ----------------------------------------------------------
  // POST /log
  // Receives diagnostic events from content.js
  // ----------------------------------------------------------

  if (
    method === "POST" &&
    url === "/log"
  ) {
    try {
      const data = await readBody(req);

      const message =
        data.message || "Extension event";

      const details =
        (
          data.details &&
          typeof data.details === "object"
        )
          ? data.details as Record<string, unknown>
          : {};

      // ------------------------------------------------------
      // SPECIFIC DIAGNOSTIC:
      // Did content.js report receiving the prompt?
      // ------------------------------------------------------

      if (
        message === "GEMINI CONTENT RECEIVED JOB"
      ) {
        await bridgeLog(
          "!!! PROMPT CONFIRMED RECEIVED BY CONTENT.JS !!!",
          {
            id: details.id,
            prompt: details.prompt,
            promptLength: details.promptLength,
            pollNumber: details.pollNumber,
            source: details.source,
            url: details.url,
            timestamp: details.timestamp,
            bridgeReceivedAt: new Date().toISOString()
          }
        );
      } else {
        // General extension diagnostic event.
        await bridgeLog(
          "CONTENT.JS DIAGNOSTIC MESSAGE RECEIVED",
          {
            message,
            ...details
          }
        );
      }

      sendJson(res, 200, {
        success: true,
        received: true,
        message
      });

    } catch (error) {
      await bridgeLog(
        "POST /log ERROR",
        {
          error: String(error)
        }
      );

      sendJson(res, 500, {
        error: String(error),
        received: false
      });
    }

    return;
  }

  // ----------------------------------------------------------
  // GET /status
  // ----------------------------------------------------------

  if (
    method === "GET" &&
    url === "/status"
  ) {
    sendJson(res, 200, {
      running: true,
      host: HOST,
      port: PORT,
      pending: pending.length,
      active: active.size,
      diagnosticLogging: true
    });

    return;
  }

  // ----------------------------------------------------------
  // UNKNOWN ROUTE
  // ----------------------------------------------------------

  await bridgeLog(
    "UNKNOWN ROUTE",
    {
      method,
      url
    }
  );

  sendJson(res, 404, {
    error: "Not found",
    method,
    url
  });
}

// ============================================================
// START SERVER
// ============================================================

export function startBridge(): Promise<void> {
  if (server?.listening) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    server = http.createServer(
      (req, res) => {
        handleRequest(req, res).catch(
          async error => {
            await bridgeLog(
              "HTTP HANDLER ERROR",
              {
                method: req.method,
                url: req.url,
                error: String(error)
              }
            );

            if (!res.headersSent) {
              sendJson(res, 500, {
                error: "Internal bridge error"
              });
            }
          }
        );
      }
    );

    server.once("error", reject);

    server.listen(PORT, HOST, () => {
      console.log(
        `[GEMINI BRIDGE] Listening on ${HOST}:${PORT}`
      );

      console.log(
        "[GEMINI BRIDGE] Diagnostic logging ENABLED"
      );

      resolve();
    });
  });
}

// ============================================================
// SEND PROMPT FROM AI CONTROL CENTER
// ============================================================

export async function sendPrompt(
  prompt: string
): Promise<string> {
  if (!server?.listening) {
    await startBridge();
  }

  return new Promise((resolve, reject) => {
    const id = randomUUID();

    const request: BridgeRequest = {
      id,
      prompt,
      resolve,
      reject,

      timer: setTimeout(() => {
        const index = pending.findIndex(
          item => item.id === id
        );

        if (index !== -1) {
          pending.splice(index, 1);
        }

        active.delete(id);

        void bridgeLog(
          "PROMPT REQUEST TIMED OUT",
          {
            id,
            prompt,
            pending: pending.length,
            active: active.size
          }
        );

        reject(
          new Error(
            "Gemini response timed out."
          )
        );
      }, REQUEST_TIMEOUT)
    };

    pending.push(request);

    // Log the original prompt entering the bridge queue.
    void bridgeLog(
      "PROMPT RECEIVED FROM AI CONTROL CENTER AND QUEUED",
      {
        id,
        prompt,
        promptLength: prompt.length,
        pending: pending.length,
        active: active.size,
        source: "sendPrompt()"
      }
    );
  });
}

// ============================================================
// STOP SERVER
// ============================================================

export function stopBridge(): Promise<void> {
  if (!server?.listening) {
    return Promise.resolve();
  }

  for (const request of [
    ...pending,
    ...active.values()
  ]) {
    clearTimeout(request.timer);

    request.reject(
      new Error("Gemini bridge stopped.")
    );
  }

  pending.length = 0;
  active.clear();

  return new Promise(resolve => {
    server!.close(() => {
      server = null;
      resolve();
    });
  });
}
