const { exec, execFileSync, spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");

function findChromeExecutable() {
	const candidates = [];

	for (const key of [
		"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe",
		"HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe",
		"HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe",
	]) {
		try {
			const result = execFileSync("reg", ["query", key, "/ve"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
			const match = result.match(/REG_SZ\s+(.+)/i);
			if (match) candidates.push(match[1].trim());
		} catch (_) {}
	}

	for (const base of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]) {
		if (base) candidates.push(path.join(base, "Google", "Chrome", "Application", "chrome.exe"));
	}

	return candidates.find((candidate) => fs.existsSync(candidate));
}

function checkDebuggingPort(port) {
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.once("error", (error) => {
			if (error.code === "EADDRINUSE") reject(new Error(`Chrome debugging port ${port} is already occupied. Close the process using that port, then try again.`));
			else reject(error);
		});
		server.listen(port, "127.0.0.1", () => server.close(resolve));
	});
}

async function waitForDebuggingEndpoint(port, timeoutMs = 15000) {
	const endpoint = `http://127.0.0.1:${port}/json/version`;
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(endpoint);
			if (response.ok) {
				const version = await response.json();
				if (version.webSocketDebuggerUrl) return;
			}
		} catch (_) {}
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
	throw new Error(`Chrome did not expose a debugging endpoint at ${endpoint} within ${timeoutMs} ms.`);
}

(async () => {
    try {	
		if (process.argv[2] === "elicit") {
			const chromePath = findChromeExecutable();
			if (!chromePath) throw new Error("Could not locate Chrome from Windows App Paths or standard installation directories.");

			const port = 9222;
			await checkDebuggingPort(port);
			const userDataDir = path.join(os.tmpdir(), "ai-control-center", "chrome-elicit-debug-profile");
			const chrome = spawn(chromePath, [
				`--remote-debugging-port=${port}`,
				`--user-data-dir=${userDataDir}`,
				"--disable-gpu-sandbox",
				"https://elicit.com/",
			], { detached: true, stdio: "ignore" });
			const launchError = new Promise((_, reject) => chrome.once("error", reject));
			chrome.unref();
			await Promise.race([waitForDebuggingEndpoint(port), launchError]);
			console.log(`Launching Elicit in Chrome with debugging port ${port} and profile ${userDataDir}`);
			return;
		}

		 exec(
			'start "" chrome.exe --remote-debugging-port=9222 "https://copilot.microsoft.com/"',
            (error) => {
                if (error) {
                    console.error("ERROR:", error.message);
                }
            }
        );
		
		exec(
            'start "" chrome.exe --remote-debugging-port=9222 "https://claude.ai/"',
            (error) => {
                if (error) {
                    console.error("ERROR:", error.message);
                }
            }
        );	

		exec(
            'start "" chrome.exe --remote-debugging-port=9222 "https://gemini.google.com/app"',
            (error) => {
                if (error) {
                    console.error("ERROR:", error.message);
                }
            }
        );

		exec(
            'start "" chrome.exe --remote-debugging-port=9222 "https://www.perplexity.ai/"',
            (error) => {
                if (error) {
                    console.error("ERROR:", error.message);
                }
            }
        );

    } catch (error) {
        console.error("ERROR:", error.message);
    }
})();
