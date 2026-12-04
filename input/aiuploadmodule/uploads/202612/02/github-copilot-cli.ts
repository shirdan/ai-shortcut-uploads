
import { spawn } from "child_process";
import type { AgentAdapter, AgentResponse } from "./types";

const COPILOT_TIMEOUT = 10 * 60 * 1000;

export const githubCopilotCliAgent: AgentAdapter = {
    id: "github-copilot-cli",
    name: "GitHub Copilot CLI",

    async run(question: string): Promise<AgentResponse> {
        const startTime = Date.now();

        return new Promise((resolve) => {
            let stdout = "";
            let stderr = "";
            let settled = false;

            const finish = (result: AgentResponse) => {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                resolve(result);
            };
			

		const child = spawn(
			"powershell.exe",
			[
				"-NoLogo",
				"-NoProfile",
				"-NonInteractive",
				"-ExecutionPolicy",
				"Bypass",
				"-Command",
				"& (Join-Path $env:APPDATA 'npm\\copilot.cmd') -p $env:COPILOT_PROMPT"
			],
			{
				windowsHide: true,
				cwd: process.cwd(),
				env: {
					...process.env,
					COPILOT_PROMPT: question
				}
			}
		);


            const timeout = setTimeout(() => {
                child.kill();
                finish({
                    agent: "GitHub Copilot CLI",
                    response: "",
                    elapsedMs: Date.now() - startTime,
                    real: false,
                    error: "Copilot CLI request timed out."
                });
            }, COPILOT_TIMEOUT);

            child.stdout?.on("data", (data) => {
                stdout += data.toString();
            });

            child.stderr?.on("data", (data) => {
                stderr += data.toString();
            });

            child.on("error", (error) => {
                finish({
                    agent: "GitHub Copilot CLI",
                    response: "",
                    elapsedMs: Date.now() - startTime,
                    real: false,
                    error: error.message
                });
            });

            child.on("close", (code) => {
                const response = stdout.trim();

                if (code === 0 && response) {
                    finish({
                        agent: "GitHub Copilot CLI",
                        response,
                        elapsedMs: Date.now() - startTime,
                        real: true,
                        model: "GitHub Copilot CLI"
                    });
                } else {
                    finish({
                        agent: "GitHub Copilot CLI",
                        response: "",
                        elapsedMs: Date.now() - startTime,
                        real: false,
                        error: stderr.trim() ||
                            `Copilot CLI exited with code ${code}.`
                    });
                }
            });
        });
    }
};
