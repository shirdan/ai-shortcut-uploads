import { spawn } from "node:child_process";
import path from "node:path";

import type { AgentAdapter, AgentResponse } from "./types";

// ------------------------------------------------------------
// CODEX CONFIGURATION
// ------------------------------------------------------------

const CODEX_TIMEOUT = 10 * 60 * 1000;

const PROJECT_DIRECTORY = process.cwd();

// ------------------------------------------------------------
// CODEX AGENT
// ------------------------------------------------------------

export const codexAgent: AgentAdapter = {

    id: "codex",

    name: "OpenAI Codex",

    async run(
        question: string,
        model?: string
    ): Promise<AgentResponse> {

        const startedAt = Date.now();

        return new Promise((resolve, reject) => {

            let stdout = "";
            let stderr = "";

            let settled = false;

            const finish = (
                error?: Error,
                response?: AgentResponse
            ) => {

                if (settled) return;

                settled = true;

                clearTimeout(timeout);

                if (error) {
                    reject(error);
                    return;
                }

                resolve(response!);
            };

            // ------------------------------------------------
            // START CODEX CLI
            // ------------------------------------------------

            const command =
                process.env.ComSpec || "cmd.exe";

            const args = [
                "/d",
                "/s",
                "/c",
                "codex exec --skip-git-repo-check --sandbox read-only -"
            ];

            const child = spawn(
                command,
                args,
                {
                    cwd: PROJECT_DIRECTORY,
                    windowsHide: true,
                    stdio: [
                        "pipe",
                        "pipe",
                        "pipe"
                    ]
                }
            );

            // ------------------------------------------------
            // STANDARD OUTPUT
            // ------------------------------------------------

            child.stdout.on("data", (data: Buffer) => {

                stdout += data.toString("utf8");

            });

            // ------------------------------------------------
            // STANDARD ERROR
            // ------------------------------------------------

            child.stderr.on("data", (data: Buffer) => {

                stderr += data.toString("utf8");

            });

            // ------------------------------------------------
            // PROCESS ERROR
            // ------------------------------------------------

            child.on("error", (error) => {

                finish(
                    new Error(
                        `Codex CLI failed to start: ${error.message}`
                    )
                );

            });

            // ------------------------------------------------
            // PROCESS EXIT
            // ------------------------------------------------

            child.on("close", (code) => {

                if (settled) return;

                const elapsedMs =
                    Date.now() - startedAt;

                const responseText =
                    stdout.trim();

                if (code !== 0) {

                    finish(
                        new Error(
                            `Codex exited with code ${code}.\n` +
                            stderr.trim()
                        )
                    );

                    return;
                }

                if (!responseText) {

                    finish(
                        new Error(
                            "Codex completed without returning a response.\n" +
                            stderr.trim()
                        )
                    );

                    return;
                }

                finish(
                    undefined,
                    {
                        agent: "Codex",
                        response: responseText,
                        elapsedMs,
                        real: true,
                        model: model || "Codex CLI"
                    }
                );

            });

            // ------------------------------------------------
            // TIMEOUT
            // ------------------------------------------------

            const timeout = setTimeout(() => {

                child.kill();

                finish(
                    new Error(
                        "Codex execution timed out."
                    )
                );

            }, CODEX_TIMEOUT);

            // ------------------------------------------------
            // SEND PROMPT THROUGH STDIN
            // ------------------------------------------------

            child.stdin.on("error", () => {
                // Process may close stdin before input finishes.
            });

            child.stdin.end(question);

        });

    }

};