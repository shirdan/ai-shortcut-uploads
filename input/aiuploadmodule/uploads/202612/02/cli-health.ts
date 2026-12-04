
import { spawn } from "child_process";

type HealthStatus = {
    online: boolean;
    status: "checking" | "online" | "offline";
    message: string;
};

type HealthResults = {
    a6: HealthStatus;
    a8: HealthStatus;
    a9: HealthStatus;
	a11: HealthStatus;
};

let health: HealthResults = {
    a6: {
        online: false,
        status: "checking",
        message: "Checking Codex..."
    },
    a8: {
        online: false,
        status: "checking",
        message: "Checking Copilot..."
    },
    a9: {
        online: false,
        status: "checking",
        message: "Checking Cursor..."
    },
	 a11: {
        online: false,
        status: "checking",
        message: "Checking Devin..."
    }
};

function runProbe(
    command: string,
    args: string[],
    prompt: string,
    expected: string,
    usePowerShell = false,
    promptEnvName = "COPILOT_HEALTH_PROMPT"
): Promise<boolean> {
    return new Promise((resolve) => {
        let stdout = "";
        let settled = false;

        const finish = (success: boolean) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            resolve(success);
        };

        const child = spawn(command, args, {
            windowsHide: true,
            cwd: process.cwd(),
            env: {
                ...process.env,
                ...(usePowerShell
                    ? { [promptEnvName]: prompt }
                    : {})
            }
        });

        const timeout = setTimeout(() => {
            child.kill();
            finish(false);
        }, 90000);

        child.stdout?.on("data", data => {
            stdout += data.toString();
        });

        child.stderr?.on("data", () => {
            // Ignore diagnostic output.
        });

        child.on("error", () => finish(false));

        child.on("close", code => {
            finish(
                code === 0 &&
                stdout.includes(expected)
            );
        });

        if (!usePowerShell && child.stdin) {
            child.stdin.on("error", () => {});
            child.stdin.end(prompt);
        }
    });
}

export async function checkCliHealth(): Promise<void> {
    health = {
        a6: {
            online: false,
            status: "checking",
            message: "Checking Codex..."
        },
        a8: {
            online: false,
            status: "checking",
            message: "Checking Copilot..."
        },
        a9: {
            online: false,
            status: "checking",
            message: "Checking Cursor..."
        }
    };

    const [codexReady, copilotReady, cursorReady] = await Promise.all([
        runProbe(
            process.env.ComSpec || "cmd.exe",
            [
                "/d",
                "/s",
                "/c",
                "codex exec --skip-git-repo-check --sandbox read-only -"
            ],
            "Reply with exactly: A6_STARTUP_HEALTH_OK",
            "A6_STARTUP_HEALTH_OK"
        ),

        runProbe(
            "powershell.exe",
            [
                "-NoLogo",
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                "& (Join-Path $env:APPDATA 'npm\\copilot.cmd') -sp $env:COPILOT_HEALTH_PROMPT"
            ],
            "Reply with exactly: A8_STARTUP_HEALTH_OK",
            "A8_STARTUP_HEALTH_OK",
            true
        ),

        runProbe(
            "powershell.exe",
            [
                "-NoLogo",
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                "& (Join-Path $env:LOCALAPPDATA 'cursor-agent\\agent.cmd') -p $env:CURSOR_HEALTH_PROMPT --mode=ask --output-format text --trust"
            ],
            "Reply with exactly: A9_STARTUP_HEALTH_OK",
            "A9_STARTUP_HEALTH_OK",
            true,
            "CURSOR_HEALTH_PROMPT"
        )
    ]);

    health = {
        a6: {
            online: codexReady,
            status: codexReady ? "online" : "offline",
            message: codexReady ? "Codex ready" : "Codex check failed"
        },
        a8: {
            online: copilotReady,
            status: copilotReady ? "online" : "offline",
            message: copilotReady ? "Copilot CLI ready" : "Copilot CLI check failed"
        },
        a9: {
            online: cursorReady,
            status: cursorReady ? "online" : "offline",
            message: cursorReady ? "Cursor CLI ready" : "Cursor CLI check failed"
        }
    };

    console.log("[CLI HEALTH]", health);
}

export function getCliHealth(): HealthResults {
    return {
        a6: { ...health.a6 },
        a8: { ...health.a8 },
        a9: { ...health.a9 },
		a11: { ...health.a11 }
    };
}
