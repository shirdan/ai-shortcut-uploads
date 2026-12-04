import type { AgentAdapter } from "./types";

import { geminiAgent } from "./gemini";
import { openaiAgent } from "./openai";
import { claudeAgent } from "./claude";
import { copilotAgent } from "./copilot";
import { grokAgent } from "./grok";
import { codexAgent } from "./codex";
import { githubCopilotCliAgent } from "./github-copilot-cli";
import { cursorAgent } from "./cursor";

// ------------------------------------------------------------
// PROVIDER REGISTRY
// ------------------------------------------------------------

const providerRegistry: Record<string, AgentAdapter> = {

    gemini: geminiAgent,

    chatgpt: openaiAgent,

    claude: claudeAgent,
	
	copilot: copilotAgent,

    grok: grokAgent,
	
	codex: codexAgent,
	
	githubCopilotCli: githubCopilotCliAgent,
	
	cursor: cursorAgent

};

// ------------------------------------------------------------
// UI AGENT MAPPING
// ------------------------------------------------------------

const agentMapping: Record<string, string> = {

    // --------------------------------------------------------
    // G1 GENERAL
    // --------------------------------------------------------

    a1: "chatgpt",
    a2: "claude",
    a3: "gemini",
    a4: "copilot",
    a5: "grok",

    // --------------------------------------------------------
    // G2 CODING
    // --------------------------------------------------------

    a6: "codex",
    a7: "claude-code",
    a8: "githubCopilotCli",
    a9: "cursor",
    a10: "windsurf"

};

// ------------------------------------------------------------
// GET AGENT
// ------------------------------------------------------------

export function getAgent(
    id: string
): AgentAdapter | undefined {

    const providerId =
        agentMapping[id] ?? id;

    return providerRegistry[providerId];

}

// ------------------------------------------------------------
// GET AVAILABLE AGENTS
// ------------------------------------------------------------

export function getAvailableAgents(): AgentAdapter[] {

    return Object.values(providerRegistry);

}

// ------------------------------------------------------------
// GET PROVIDER ID
// ------------------------------------------------------------

export function getProviderId(
    id: string
): string {

    return agentMapping[id] ?? id;

}