import { useState, useEffect, type KeyboardEvent } from "react";
import "./App.css";
import { parseCommand } from "./commandParser";

// ============================================================
// TYPES
// ============================================================

type Agent = {
    id: string;
    name: string;
    model: string;
    group: string;
    online: boolean;
};

type AgentGroup = {
    id: string;
    name: string;
    agents: string[];
};

type ConversationSummary = {
    id: string;
    date: string;
    topic: string;
    summary: string;
    agents: string[];
};

type StreamEvent = {
    type: "started" | "agent" | "complete" | "error";
    conversationId?: string;
    agent?: string;
    response?: string;
    responseId?: string;
    elapsedMs?: number;
    real?: boolean;
    model?: string;
    error?: string;
};

// ============================================================
// AGENTS
// ============================================================

const agents: Agent[] = [
    {
        id: "a1",
        name: "ChatGPT",
        model: "gpt-6-astra",
        group: "g1",
        online: true
    },
    {
        id: "a2",
        name: "Claude",
        model: "claude",
        group: "g1",
        online: false
    },
    {
        id: "a3",
        name: "Gemini",
        model: "gemini-3.8-flash",
        group: "g1",
        online: true
    },
    {
        id: "a4",
        name: "Copilot",
        model: "copilot",
        group: "g1",
        online: true
    },
    {
        id: "a5",
        name: "Grok",
        model: "grok",
        group: "g1",
        online: false
    },
    {
        id: "a27",
        name: "Kimi",
        model: "kimi",
        group: "g1",
        online: false
    },
    {
        id: "a28",
        name: "GLM",
        model: "glm",
        group: "g1",
        online: false
    },
    {
        id: "a29",
        name: "DeepSeek",
        model: "deepseek",
        group: "g1",
        online: false
    },
    {
        id: "a6",
        name: "Codex",
        model: "codex",
        group: "g2",
        online: false
    },
    {
        id: "a7",
        name: "Claude Code",
        model: "claude-code",
        group: "g2",
        online: false
    },
    {
        id: "a8",
        name: "GitHub Copilot",
        model: "github-copilot",
        group: "g2",
        online: false
    },
    {
        id: "a9",
        name: "Cursor",
        model: "cursor",
        group: "g2",
        online: false
    },
    {
        id: "a10",
        name: "Windsurf",
        model: "windsurf",
        group: "g2",
        online: false
    },
	{
		id: "a11",
		name: "Devin CLI",
		model: "devin-cli",
		group: "g2",
		online: false
	},
	    {
        id: "a12",
        name: "Perplexity",
        model: "perplexity",
        group: "g3",
        online: false
    },
    {
        id: "a13",
        name: "Elicit",
        model: "elicit",
        group: "g3",
        online: false
    },
    {
        id: "a14",
        name: "Semantic Scholar",
        model: "semantic-scholar",
        group: "g3",
        online: false
    },
    {
        id: "a15",
        name: "OpenAlex",
        model: "openalex",
        group: "g3",
        online: false
    },
    {
        id: "a16",
        name: "Tavily",
        model: "tavily",
        group: "g3",
        online: false
    },
	{
		id: "a17",
		name: "Google Scholar",
		model: "google-scholar",
		group: "g3",
		online: false
	},
	{
		id: "a25",
		name: "ChatGPT Work",
		model: "chatgpt-work",
		group: "g4",
		online: false
	},
	{
		id: "a26",
		name: "Claude Computer Use",
		model: "claude-computer-use",
		group: "g4",
		online: false
	},
	{
		id: "a30",
		name: "Midjourney",
		model: "midjourney",
		group: "g5",
		online: false
	},
	{
		id: "a31",
		name: "Adobe Firefly",
		model: "adobe-firefly",
		group: "g5",
		online: false
	},
	{
		id: "a32",
		name: "Runway",
		model: "runway",
		group: "g5",
		online: false
	},
	{
		id: "a33",
		name: "OpenAI Sora",
		model: "openai-sora",
		group: "g5",
		online: false
	},
	{
		id: "a34",
		name: "Google Veo",
		model: "google-veo",
		group: "g5",
		online: false
	},
	{
		id: "a35",
		name: "Kling AI",
		model: "kling-ai",
		group: "g5",
		online: false
	},
	{
		id: "a36",
		name: "ElevenLabs",
		model: "elevenlabs",
		group: "g6",
		online: false
	},
	{
		id: "a37",
		name: "Deepgram",
		model: "deepgram",
		group: "g6",
		online: false
	},
	{
		id: "a38",
		name: "AssemblyAI",
		model: "assemblyai",
		group: "g6",
		online: false
	},
	{
		id: "a39",
		name: "Julius AI",
		model: "julius-ai",
		group: "g7",
		online: false
	},
	{
		id: "a40",
		name: "Hex",
		model: "hex",
		group: "g7",
		online: false
	},
	{
		id: "a41",
		name: "Rows AI",
		model: "rows-ai",
		group: "g7",
		online: false
	},
	{
		id: "a42",
		name: "Microsoft 365 Copilot",
		model: "microsoft-365-copilot",
		group: "g8",
		online: false
	},
	{
		id: "a43",
		name: "Gamma",
		model: "gamma",
		group: "g8",
		online: false
	},
	{
		id: "a44",
		name: "Notion AI",
		model: "notion-ai",
		group: "g8",
		online: false
	},
	{
		id: "a45",
		name: "Coda AI",
		model: "coda-ai",
		group: "g8",
		online: false
	},
	{
		id: "a46",
		name: "n8n",
		model: "n8n",
		group: "g9",
		online: false
	},
	{
		id: "a47",
		name: "Zapier",
		model: "zapier",
		group: "g9",
		online: false
	},
	{
		id: "a48",
		name: "Make",
		model: "make",
		group: "g9",
		online: false
	},
	{
		id: "a49",
		name: "OpenClaw",
		model: "openclaw",
		group: "g9",
		online: false
	},
	{
		id: "a50",
		name: "Browser Use",
		model: "browser-use",
		group: "g4",
		online: false
	},
	{
		id: "a51",
		name: "Skyvern",
		model: "skyvern",
		group: "g4",
		online: false
	},
	{
		id: "a52",
		name: "UI-TARS Desktop",
		model: "ui-tars-desktop",
		group: "g4",
		online: false
	},
	{
		id: "a53",
		name: "Manus",
		model: "manus",
		group: "g4",
		online: false
	},
	{
		id: "a54",
		name: "Simular Agent S",
		model: "simular-agent-s",
		group: "g4",
		online: false
	},
	{
		id: "a55",
		name: "Stagehand",
		model: "stagehand",
		group: "g4",
		online: false
	},
];

// ============================================================
// GROUPS
// ============================================================

const groups: AgentGroup[] = [
    {
        id: "g1",
        name: "GENERAL",
        agents: ["a1", "a2", "a3", "a4", "a5", "a27", "a28", "a29"]
    },
    {
        id: "g2",
        name: "CODING",
        agents: ["a6", "a7", "a8", "a9", "a10","a11"]
    },
	{
        id: "g3",
        name: "RESEARCH",
        agents: ["a12", "a13", "a14", "a15", "a16","a17","a18","a19","a20","a21","a22","a23","a24"]
    },
    {
        id: "g4",
        name: "COMPUTER USE",
        agents: ["a25", "a26", "a50", "a51", "a52", "a53", "a54", "a55"]
    },
    {
        id: "g5",
        name: "CREATIVE & MEDIA",
        agents: ["a30", "a31", "a32", "a33", "a34", "a35"]
    },
    {
        id: "g6",
        name: "VOICE & AUDIO",
        agents: ["a36", "a37", "a38"]
    },
    {
        id: "g7",
        name: "DATA & ANALYTICS",
        agents: ["a39", "a40", "a41"]
    },
    {
        id: "g8",
        name: "PRODUCTIVITY & OFFICE",
        agents: ["a42", "a43", "a44", "a45"]
    },
    {
        id: "g9",
        name: "AUTOMATION & WORKFLOWS",
        agents: ["a46", "a47", "a48", "a49"]
    }
];

// ============================================================
// APPLICATION
// ============================================================

function App() {

    // --------------------------------------------------------
    // STATE
    // --------------------------------------------------------

    const [selectedAgents, setSelectedAgents] = useState<string[]>([
        "a1",
        "a2",
        "a3"
    ]);

    const [prompt, setPrompt] = useState("");

    const [responses, setResponses] = useState<Record<string, string>>({});

    const [groupsOpen, setGroupsOpen] = useState<Record<string, boolean>>({
        g1: true,
        g2: true,
		g3: true,
		g4: true,
		g5: true,
		g6: true,
		g7: true,
		g8: true,
		g9: true
    });

    const [sidebarOpen, setSidebarOpen] = useState(true);

    const [conversationsOpen, setConversationsOpen] = useState(true);

    const [conversations, setConversations] = useState<ConversationSummary[]>([]);

    const [runningAgents, setRunningAgents] = useState<string[]>([]);

    const [isRunning, setIsRunning] = useState(false);
	
	const [cliHealth, setCliHealth] = useState({
    a6: false,
    a8: false,
	a9: false,
	a11: false
	});

	useEffect(() => {
		let active = true;

		const checkAgentHealth = async () => {
			try {
				const response = await fetch(
					"http://localhost:3001/api/agent-health",
					{ cache: "no-store" }
				);

				if (!response.ok) {
					throw new Error("Health endpoint unavailable");
				}

				const health = await response.json();

				if (active) {
					setCliHealth({
						a6: health.a6?.online === true,
						a8: health.a8?.online === true,
						a9: health.a9?.online === true,
						a11: health.a11?.online === true
					});
				}
			} catch {
				if (active) {
					setCliHealth({
						a6: false,
						a8: false,
						a9: false,
						a11: false
					});
				}
			}
		};

		checkAgentHealth();

		const interval = window.setInterval(checkAgentHealth, 3000);

		return () => {
			active = false;
			window.clearInterval(interval);
		};
	}, []);

    // --------------------------------------------------------
    // AGENT LOOKUP
    // --------------------------------------------------------

	function getAgent(id: string) {
		const agent = agents.find((agent) => agent.id === id);

		if (!agent) return undefined;

		if (id === "a6") {
			return { ...agent, online: cliHealth.a6 };
		}

		if (id === "a8") {
			return { ...agent, online: cliHealth.a8 };
		}
		
		if (id === "a9") {
			return { ...agent, online: cliHealth.a9 };
		}
		
		if (id === "a11") {
			return { ...agent, online: cliHealth.a11 };
		}

		return agent;
	}
    // --------------------------------------------------------
    // AGENT SELECTION
    // --------------------------------------------------------

    function toggleAgent(id: string) {

        setSelectedAgents((current) => {

            if (current.includes(id)) {
                return current.filter((agentId) => agentId !== id);
            }

            return [...current, id];
        });
    }

    // --------------------------------------------------------
    // GROUP EXPANSION
    // --------------------------------------------------------

    function toggleGroupOpen(id: string) {

        setGroupsOpen((current) => ({
            ...current,
            [id]: !current[id]
        }));
    }

    // --------------------------------------------------------
    // GROUP SELECTION
    // --------------------------------------------------------

    function toggleGroupSelection(group: AgentGroup) {

        const allSelected = group.agents.every((id) =>
            selectedAgents.includes(id)
        );

        if (allSelected) {

            setSelectedAgents((current) =>
                current.filter((id) => !group.agents.includes(id))
            );

        } else {

            setSelectedAgents((current) => [
                ...current,
                ...group.agents.filter((id) => !current.includes(id))
            ]);
        }
    }

    // ========================================================
    // STREAM PROCESSING
    // ========================================================

    async function processStream(
        response: Response,
        targetIds: string[],
        commandMessage: string,
        commandName: string
    ) {

        if (!response.body) {
            throw new Error("The server did not provide a response stream.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        let buffer = "";
        let conversationId = "";
        let completed = false;

        function processEvent(line: string) {

            if (!line.trim()) {
                return;
            }

            let event: StreamEvent;

            try {
                event = JSON.parse(line) as StreamEvent;
            } catch {
                console.error("Invalid stream event:", line);
                return;
            }

            // ------------------------------------------------
            // STREAM STARTED
            // ------------------------------------------------

            if (event.type === "started") {

                if (event.conversationId) {
                    conversationId = event.conversationId;
                }

                return;
            }

            // ------------------------------------------------
            // INDIVIDUAL AGENT RESPONSE
            // ------------------------------------------------

            if (event.type === "agent") {

                if (!event.agent) {
                    return;
                }

                const agentId = event.agent;

                const responseText =
                    typeof event.response === "string"
                        ? event.response
                        : "";

                const displayedResponse =
                    event.error
                        ? `Error: ${event.error}`
                        : responseText;

                setResponses((current) => ({
                    ...current,
                    [agentId]: displayedResponse
                }));

                setRunningAgents((current) =>
                    current.filter((id) => id !== agentId)
                );

                return;
            }

            // ------------------------------------------------
            // STREAM COMPLETE
            // ------------------------------------------------

            if (event.type === "complete") {

                completed = true;

                if (event.conversationId) {
                    conversationId = event.conversationId;
                }

                const now = new Date();

                const conversation: ConversationSummary = {
                    id: conversationId || `conversation-${Date.now()}`,

                    date: now.toLocaleString(),

                    topic:
                        commandMessage.length > 60
                            ? commandMessage.slice(0, 60) + "..."
                            : commandMessage,

                    summary:
                        `${commandName.toUpperCase()} sent to ${
                            targetIds.map((id) => id.toUpperCase()).join(", ")
                        }.`,

                    agents: targetIds.map((id) => id.toUpperCase())
                };

                setConversations((current) => [
                    conversation,
                    ...current.filter((item) => item.id !== conversation.id)
                ]);

                return;
            }

            // ------------------------------------------------
            // STREAM ERROR
            // ------------------------------------------------

            if (event.type === "error") {

                const message = event.error || "Server streaming error.";

                setResponses((current) => {

                    const next = { ...current };

                    targetIds.forEach((id) => {

                        if (runningAgents.includes(id)) {
                            next[id] = `Error: ${message}`;
                        }

                    });

                    return next;
                });

                return;
            }
        }

        try {

            while (true) {

                const { value, done } = await reader.read();

                if (done) {
                    break;
                }

                buffer += decoder.decode(value, { stream: true });

                const lines = buffer.split("\n");

                buffer = lines.pop() || "";

                for (const line of lines) {
                    processEvent(line);
                }
            }

            buffer += decoder.decode();

            if (buffer.trim()) {
                processEvent(buffer);
            }

            if (!completed) {
                throw new Error("The server stream ended before completion.");
            }

        } finally {

            reader.releaseLock();
        }
    }

    // ========================================================
    // RUN COMMAND
    // ========================================================

    async function runAgents() {

        const rawPrompt = prompt.trim();

        if (!rawPrompt || isRunning) {
            return;
        }

        // ----------------------------------------------------
        // GROUP MAPPING FOR COMMAND PARSER
        // ----------------------------------------------------

        const groupMap: Record<string, string[]> =
            Object.fromEntries(
                groups.map((group) => [
                    group.id,
                    group.agents
                ])
            );

        // ----------------------------------------------------
        // PARSE COMMAND
        // ----------------------------------------------------

        const command = parseCommand(rawPrompt, groupMap);

        if (!command) {

            setResponses((current) => ({
                ...current,
                a1: "Invalid command. Check the command syntax and targets."
            }));

            return;
        }

        // ----------------------------------------------------
        // UI-REPLACE
        // ----------------------------------------------------

        if (command.command === "ui-replace") {

            setSelectedAgents(command.targets);

            setPrompt("");

            return;
        }

        // ----------------------------------------------------
        // DETERMINE TARGET AGENTS
        // ----------------------------------------------------

        const targetIds =
            command.targets.length > 0
                ? command.targets
                : selectedAgents;

        if (targetIds.length === 0) {

            setResponses((current) => ({
                ...current,
                a1: "No agents selected. Select at least one agent."
            }));

            return;
        }

        // ----------------------------------------------------
        // VALIDATE TARGETS
        // ----------------------------------------------------

        const validTargetIds = targetIds.filter((id) =>
            agents.some((agent) => agent.id === id)
        );

        if (validTargetIds.length === 0) {

            setResponses((current) => ({
                ...current,
                a1: "None of the requested agents are registered in the interface."
            }));

            return;
        }

        // ----------------------------------------------------
        // INITIALIZE REQUEST
        // ----------------------------------------------------

        setIsRunning(true);

        setRunningAgents(validTargetIds);

        setResponses((current) => {

            const next = { ...current };

            validTargetIds.forEach((id) => {
                next[id] = "Waiting for response...";
            });

            return next;
        });

        try {

            // ------------------------------------------------
            // SEND REQUEST
            // ------------------------------------------------

            const response = await fetch(
                "http://localhost:3001/api/agents",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        agents: validTargetIds.map((id) => {

                            const agent = getAgent(id);

                            return {
                                id,
                                model: agent?.model
                            };
                        }),

                        question: command.message
                    })
                }
            );

            // ------------------------------------------------
            // HTTP ERROR
            // ------------------------------------------------

            if (!response.ok) {

                let errorMessage = `Server returned ${response.status}`;

                try {

                    const errorData = await response.json();

                    if (typeof errorData.error === "string") {
                        errorMessage = errorData.error;
                    }

                } catch {
                    // Keep the HTTP status message.
                }

                throw new Error(errorMessage);
            }

            // ------------------------------------------------
            // READ NDJSON STREAM
            // ------------------------------------------------

            await processStream(
                response,
                validTargetIds,
                command.message,
                command.command
            );

            setPrompt("");

        } catch (error) {

            const message =
                error instanceof Error
                    ? error.message
                    : "Request failed.";

            setResponses((current) => {

                const next = { ...current };

                validTargetIds.forEach((id) => {

                    if (
                        next[id] === "Waiting for response..." ||
                        runningAgents.includes(id)
                    ) {
                        next[id] = `Error: ${message}`;
                    }

                });

                return next;
            });

        } finally {

            setRunningAgents([]);

            setIsRunning(false);
        }
    }

    // ========================================================
    // PROMPT KEYBOARD HANDLER
    // ========================================================

    function handlePromptKeyDown(
        event: KeyboardEvent<HTMLTextAreaElement>
    ) {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            runAgents();
        }
    }

    // ========================================================
    // SIDEBAR
    // ========================================================

    function renderSidebar() {

        return (

            <aside
                className={
                    sidebarOpen
                        ? "sidebar"
                        : "sidebar sidebar-collapsed"
                }
            >

                <div className="sidebar-header">

                    {sidebarOpen && (
                        <span>
                            AGENT GROUPS
                        </span>
                    )}

                    <button
                        className="sidebar-toggle"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? "‹" : "›"}
                    </button>

                </div>

                {sidebarOpen && (

                    <div className="groups-list">

                        {groups.map((group) => {

                            const selectedCount =
                                group.agents.filter((id) =>
                                    selectedAgents.includes(id)
                                ).length;

                           const allSelected = group.agents.length > 0 && selectedCount === group.agents.length;

                            return (

                                <div
                                    className="group"
                                    key={group.id}
                                >

                                    <div className="group-header">

                                        <button
                                            className="group-arrow"
                                            onClick={() =>
                                                toggleGroupOpen(group.id)
                                            }
                                        >
                                            {groupsOpen[group.id] ? "▼" : "▶"}
                                        </button>

                                        <input type="checkbox" checked={allSelected} disabled={group.agents.length === 0} onChange={() => toggleGroupSelection(group)}/>

                                        <span className="group-name">
                                            {group.id.toUpperCase()}{" "}
                                            {group.name}
                                        </span>

                                        <span className="group-count">
                                            {selectedCount}/{group.agents.length}
                                        </span>

                                    </div>

                                    {groupsOpen[group.id] && (

                                        <div className="group-agents">

                                            {group.agents.map((id) => {

                                                const agent = getAgent(id);

                                                if (!agent) {
                                                    return null;
                                                }

                                                const selected =
                                                    selectedAgents.includes(agent.id);

                                                return (

                                                    <div
                                                        className="sidebar-agent"
                                                        key={id}
                                                    >

                                                        <input
                                                            type="checkbox"
                                                            checked={selected}
                                                            onChange={() =>
                                                                toggleAgent(id)
                                                            }
                                                        />

                                                        <span className="agent-number">
                                                            {id.toUpperCase()}
                                                        </span>

                                                        <span>
                                                            {agent.name}
                                                        </span>

                                                        <span
                                                            className={
                                                                selected
                                                                    ? "selection-dot selected-dot"
                                                                    : "selection-dot"
                                                            }
                                                            title={
                                                                selected
                                                                    ? "Selected"
                                                                    : "Not selected"
                                                            }
                                                        />

                                                        <span
                                                            className={
                                                                agent.online
                                                                    ? "online-dot online-glow"
                                                                    : "offline-dot"
                                                            }
                                                            title={
                                                                agent.online
                                                                    ? "Online"
                                                                    : "Offline"
                                                            }
                                                        />

                                                    </div>
                                                );
                                            })}

                                        </div>
                                    )}

                                </div>
                            );
                        })}

                    </div>
                )}

            </aside>
        );
    }

    // ========================================================
    // AGENT CARD
    // ========================================================

    function renderAgent(id: string) {

        const agent = getAgent(id);

        if (!agent) {
            return null;
        }

        const selected = selectedAgents.includes(agent.id);

        const running = runningAgents.includes(agent.id);

        return (

            <div
                className={
                    selected
                        ? "agent-card selected"
                        : "agent-card"
                }
                key={agent.id}
            >

                <button
                    className="agent-button"
                    onClick={() => toggleAgent(agent.id)}
                >

                    <span className="agent-id">
                        {agent.id.toUpperCase()}
                    </span>

                    <span className="agent-name">
                        {agent.name}
                    </span>

                    <span
                        className={
                            selected
                                ? "selection-dot selected-dot"
                                : "selection-dot"
                        }
                        title={
                            selected
                                ? "Selected"
                                : "Not selected"
                        }
                    />

                    <span
                        className={
                            agent.online
                                ? "online-dot online-glow"
                                : "offline-dot"
                        }
                        title={
                            agent.online
                                ? "Online"
                                : "Offline"
                        }
                    />

                </button>

                {responses[agent.id] !== undefined && (

                    <div className="agent-response">

                        <div className="response-header">

                            <span>
                                {agent.id.toUpperCase()} RESPONSE
                            </span>

                            {running && (
                                <span className="response-online">
                                    WORKING
                                </span>
                            )}

                            {!running && agent.online && (
                                <span className="response-online">
                                    ONLINE
                                </span>
                            )}

                        </div>

                        <div className="response-body">
                            {responses[agent.id]}
                        </div>

                    </div>
                )}

            </div>
        );
    }

    // ========================================================
    // CONVERSATION PANE
    // ========================================================

    function renderConversationPane() {

        if (conversationsOpen) {

            return (

                <aside className="conversation-pane">

                    <div className="conversation-header">

                        <button
                            className="conversation-toggle"
                            onClick={() => setConversationsOpen(false)}
                            title="Collapse conversations"
                        >
                            ›
                        </button>

                        <span>
                            CONVERSATIONS
                        </span>

                    </div>

                    <div className="conversation-list">

                        {conversations.length === 0 && (

                            <div className="empty-conversations">
                                No conversations yet.
                            </div>
                        )}

                        {conversations.map((conversation) => (

                            <div
                                className="conversation-item"
                                key={conversation.id}
                            >

                                <div className="conversation-topic">
                                    {conversation.topic}
                                </div>

                                <div className="conversation-date">
                                    {conversation.date}
                                </div>

                                <div className="conversation-summary">
                                    {conversation.summary}
                                </div>

                                <div className="conversation-agents">
                                    {conversation.agents.join(", ")}
                                </div>

                            </div>
                        ))}

                    </div>

                </aside>
            );
        }

        return (

            <button
                className="conversation-open-button"
                onClick={() => setConversationsOpen(true)}
                title="Open conversations"
            >
                ‹
            </button>
        );
    }

    // ========================================================
    // MAIN UI
    // ========================================================

    return (

        <div className="app">

            <header className="header">

                <div className="app-title">

                    AI CONTROL CENTER

                    <span className="app-version">
                        VERSION 0.1.0
                    </span>

                </div>

            </header>

            <div className="workspace">

                {renderSidebar()}

                <main className="main-content">

                    <div className="center-container">

                        <section className="chat-center">

                            <div className="chat-panel">

                                <textarea
                                    value={prompt}
                                    onChange={(event) =>
                                        setPrompt(event.target.value)
                                    }
                                    onKeyDown={handlePromptKeyDown}
                                    placeholder={
                                        "Enter command or prompt...\n\n" +
                                        "Examples:\n" +
                                        "/ask a1,a3\nWhat is an electronic circuit?\n" +
                                        "/ask g1\nExplain artificial intelligence"
                                    }
                                />

                                <div className="chat-controls">

                                    <div className="selected-count">

                                        {selectedAgents.length}{" "}
                                        agent
                                        {selectedAgents.length === 1 ? "" : "s"}{" "}
                                        selected

                                    </div>

                                    <button
                                        className="send-button"
                                        onClick={runAgents}
                                        disabled={isRunning}
                                    >
                                        {isRunning ? "RUNNING..." : "SEND"}
                                    </button>

                                </div>

                            </div>

                        </section>

                        {groups.map((group) => (
                            <section className="agent-section" key={group.id}>
                                <div className="agent-section-title">
                                    {group.id.toUpperCase()} {group.name}
                                </div>

                                <div className="agent-row">
                                    {group.agents
                                        .filter((id) =>
                                            agents.some((agent) =>
                                                agent.id === id && agent.group === group.id
                                            )
                                        )
                                        .map(renderAgent)}
                                </div>
                            </section>
                        ))}

                    </div>

                </main>

                {renderConversationPane()}

            </div>

        </div>
    );
}

export default App;
