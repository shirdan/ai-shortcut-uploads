
import { getAgent } from "../registry";

export const a9Input = {

    id: "a9",

    async execute(question: string, model?: string) {

        const agent = getAgent("cursor");

        if (!agent) {
            throw new Error("Cursor CLI adapter is not registered.");
        }

        return agent.run(question, model);
    }
};
