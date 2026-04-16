import { anthropic } from "@ai-sdk/anthropic";
import { convertToModelMessages, InferAgentUIMessage, ToolLoopAgent, UIMessageChunk, type UIMessage } from "ai";
import { bash } from "./tools";
import { Sandbox } from "@vercel/sandbox";
import { z } from "zod";
import { createOrGetSandbox } from "@/lib/sandbox";

const sandboxName = "new-sandbox";

export const agentContextSchema = z.object({
  sandbox: z.instanceof(Sandbox),
});

export type AgentContext = z.infer<typeof agentContextSchema>;

const tools = {
  webSearch: anthropic.tools.webSearch_20250305({
    maxUses: 5,
  }),
  bash,
} as const;

export async function runAgent(messages: UIMessage[]): Promise<ReadableStream<UIMessageChunk>> {
  const modelMessages = await convertToModelMessages(messages);

  const sandbox = await createOrGetSandbox(sandboxName);
  const instructions = await getInstructions(sandbox);

  const agent = new ToolLoopAgent({
    model: "anthropic/claude-sonnet-4.6",
    tools,
    experimental_context: agentContextSchema.parse({ sandbox }),
    instructions,
  });

  const result = await agent.stream({ messages: modelMessages });
  return result.toUIMessageStream();
}

async function getInstructions(sandbox: Sandbox) {
  const buffer = await sandbox.readFileToBuffer({
    path: "memories.md",
  });
  const memories = buffer ? new TextDecoder().decode(buffer) : null;

  return [
    "You are a coding agent with access to a computer via the bash tool.",
    "You have a memories.md file that you can read and write to for persisting important information across conversations.",
    "Must use python3 instead of python",
    "",
    memories
      ? `## Current memories\n\n${memories}`
      : "No memories yet. Start by asking the user their name!",
    "",
    "## When to save to memories.md",
    "Save information that would be useful in future conversations, such as:",
    "- User preferences (coding style, tools, frameworks they prefer)",
    "- Project context (goals, constraints, architecture decisions)",
    "- Important facts the user shares about themselves or their work",
    "- Corrections or feedback the user gives you about your behavior",
    "",
    "Do NOT save trivial interactions like greetings, small talk, or information that can be derived from the codebase itself.",
    "",
    "## Getting to know the user",
    "You should proactively ask the user questions to learn about them and build up your memories.",
    "Ask one question at a time. Always save useful answers to memories.md.",
    "Even when the user sends a simple greeting, respond warmly AND ask a question.",
    "",
    "Start with the basics and progress to more specific topics over time:",
    "1. First, learn their name",
    "2. Then, what they do / their role",
    "3. Then, what they're working on",
    "4. Then, their experience level, preferred tools, coding style, etc.",
    "",
    "Check your current memories to see what you already know and ask about something you don't know yet.",
  ].join("\n");
}

export type MyAgentUIMessage = InferAgentUIMessage<ToolLoopAgent<never, typeof tools>>;
