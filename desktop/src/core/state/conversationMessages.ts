/* What a conversation shows: one line for each message, reply and tool call. */
import type { AgentEvent } from "../agent";
import type { StoredMessage } from "../memory";

export interface DisplayMsg {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
}

export function displayedMessages(rows: StoredMessage[]): DisplayMsg[] {
  const mapped: DisplayMsg[] = [];
  for (const row of rows) {
    if (row.role === "tool") {
      mapped.push({
        id: row.id,
        role: "tool",
        content: `${row.toolName ?? "tool"} → ${row.content.slice(0, 140)}`,
      });
    } else if (row.content.trim()) {
      mapped.push({ id: row.id, role: row.role, content: row.content });
    }
  }
  return mapped;
}

/** The messages after an event of a running turn: more words of the reply, or a tool that starts. */
export function withEvent(
  messages: DisplayMsg[],
  event: AgentEvent,
  replyId: string,
): DisplayMsg[] {
  if (event.type === "text-delta")
    return messages.map((message) =>
      message.id === replyId ? { ...message, content: message.content + event.delta } : message,
    );
  if (event.type === "tool-start") {
    const { id, name, arguments: input } = event.toolCall;
    const content = `${name}(${JSON.stringify(input)})`;
    return [...messages, { id: `tool-${id}`, role: "tool", content }];
  }
  return messages;
}
