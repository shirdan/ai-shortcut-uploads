export type AgentCategory =
    | "general"
    | "coding"
    | "computer-use"
    | "enterprise"
    | "open-source";

export type AgentStatus =
    | "online"
    | "offline"
    | "error"
    | "not-configured";

export type CostTier =
    | "free"
    | "very-low"
    | "low"
    | "medium"
    | "high"
    | "very-high";

export type AgentModel = {
    id: string;
    name: string;

    costTier: CostTier;

    inputCostPerMillion?: number;
    outputCostPerMillion?: number;

    enabled: boolean;
};

export type AgentDefinition = {
    id: string;
    name: string;
    provider: string;

    category: AgentCategory;

    enabled: boolean;
    available: boolean;

    apiRequired: boolean;
    apiKeyName?: string;

    status: AgentStatus;

    models: AgentModel[];

    supportsText: boolean;
    supportsCode: boolean;
    supportsBrowser: boolean;
    supportsTools: boolean;
};


/*
========================================================
GENERAL AGENTS
========================================================
*/

export const agents: AgentDefinition[] = [

    {
        id: "chatgpt",
        name: "ChatGPT",
        provider: "OpenAI",

        category: "general",

        enabled: true,
        available: true,

        apiRequired: true,
        apiKeyName: "OPENAI_API_KEY",

        status: "online",

        models: [

            {
                id: "gpt-6-astra",
                name: "GPT-6 Astra",
                costTier: "medium",
                enabled: true
            }

        ],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "gemini",
        name: "Gemini",
        provider: "Google",

        category: "general",

        enabled: true,
        available: true,

        apiRequired: true,
        apiKeyName: "GEMINI_API_KEY",

        status: "online",

        models: [

            {
                id: "gemini-3.8-flash",
                name: "Gemini 3.8 Flash",
                costTier: "low",
                enabled: true
            }

        ],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: false,
        supportsTools: true
    },


    {
        id: "claude",
        name: "Claude",
        provider: "Anthropic",

        category: "general",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "ANTHROPIC_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "grok",
        name: "Grok",
        provider: "xAI",

        category: "general",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "XAI_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "copilot",
        name: "Copilot",
        provider: "Microsoft",

        category: "general",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "MICROSOFT_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    /*
    ========================================================
    CODING
    ========================================================
    */

    {
        id: "codex",
        name: "Codex",
        provider: "OpenAI",

        category: "coding",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "OPENAI_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "claude-code",
        name: "Claude Code",
        provider: "Anthropic",

        category: "coding",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "ANTHROPIC_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "github-copilot",
        name: "GitHub Copilot",
        provider: "GitHub",

        category: "coding",

        enabled: true,
        available: false,

        apiRequired: true,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: false,
        supportsTools: true
    },


    {
        id: "cursor",
        name: "Cursor",
        provider: "Cursor",

        category: "coding",

        enabled: true,
        available: false,

        apiRequired: true,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "windsurf",
        name: "Windsurf",
        provider: "Windsurf",

        category: "coding",

        enabled: true,
        available: false,

        apiRequired: true,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    /*
    ========================================================
    COMPUTER USE
    ========================================================
    */

    {
        id: "openai-computer-use",
        name: "OpenAI Computer Use",
        provider: "OpenAI",

        category: "computer-use",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "OPENAI_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "claude-computer-use",
        name: "Claude Computer Use",
        provider: "Anthropic",

        category: "computer-use",

        enabled: true,
        available: false,

        apiRequired: true,
        apiKeyName: "ANTHROPIC_API_KEY",

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: true,
        supportsTools: true
    },


    /*
    ========================================================
    ENTERPRISE
    ========================================================
    */

    {
        id: "copilot-studio",
        name: "Copilot Studio",
        provider: "Microsoft",

        category: "enterprise",

        enabled: true,
        available: false,

        apiRequired: true,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: false,
        supportsBrowser: true,
        supportsTools: true
    },


    {
        id: "amazon-bedrock",
        name: "Amazon Bedrock",
        provider: "AWS",

        category: "enterprise",

        enabled: true,
        available: false,

        apiRequired: true,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: false,
        supportsTools: true
    },


    /*
    ========================================================
    OPEN SOURCE / DEVELOPER
    ========================================================
    */

    {
        id: "ollama",
        name: "Ollama",
        provider: "Ollama",

        category: "open-source",

        enabled: true,
        available: false,

        apiRequired: false,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: false,
        supportsTools: true
    },


    {
        id: "open-webui",
        name: "Open WebUI",
        provider: "Open Source",

        category: "open-source",

        enabled: true,
        available: false,

        apiRequired: false,

        status: "not-configured",

        models: [],

        supportsText: true,
        supportsCode: true,
        supportsBrowser: false,
        supportsTools: true
    }

];