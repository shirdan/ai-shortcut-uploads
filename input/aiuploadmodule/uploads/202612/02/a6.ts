import { getAgent } from "../registry";

export const a6Input = {
    id: "a6",

    async execute(question: string, model?: string) {

        const agent = getAgent("codex");

        if (!agent) {
            throw new Error("Codex adapter is not registered.");
        }

        return agent.run(question, model);
    }
};