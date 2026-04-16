import { createUIMessageStreamResponse, UIMessage } from "ai";
import { runAgent } from "@/lib/agent";

export const POST = async (req: Request) => {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const stream = await runAgent(messages);

  return createUIMessageStreamResponse({ stream });
};
