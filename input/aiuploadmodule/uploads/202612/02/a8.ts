
import { getAgent } from "../registry";

export const a8Input = {
    id: "a8",

    async execute(question: string, model?: string) {

        const agent = getAgent("githubCopilotCli");

        if (!agent) {
            throw new Error(
                "GitHub Copilot CLI adapter is not registered."
            );
        }

        return agent.run(question, model);
    }
};
