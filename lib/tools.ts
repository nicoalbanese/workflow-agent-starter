import { tool } from "ai";
import { z } from "zod";
import { agentContextSchema } from "./agent";

export const bash = tool({
  description: "Run a bash command in the sandbox environment",
  inputSchema: z.object({
    command: z.string().describe("The bash command to run"),
  }),
  execute: async ({ command }, { experimental_context }) => {
    const context = agentContextSchema.parse(experimental_context);
    const result = await context.sandbox.runCommand("bash", ["-lc", command]);
    return {
      stdout: await result.stdout(),
      stderr: await result.stderr(),
      exitCode: result.exitCode,
    };
  },
});