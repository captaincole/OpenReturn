/* What the conversation shows: one line for each message, reply and tool call. */
import type { AgentEvent } from "../../core/agent";
import type { StoredMessage } from "../../core/memory";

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

/** Shows an event of a running turn: more words of the reply, or a tool that starts. */
export function showTurnEvent(
  event: AgentEvent,
  replyId: string,
  setMessages: (change: (prev: DisplayMsg[]) => DisplayMsg[]) => void,
): void {
  if (event.type === "text-delta") {
    setMessages((prev) =>
      prev.map((message) =>
        message.id === replyId ? { ...message, content: message.content + event.delta } : message,
      ),
    );
  } else if (event.type === "tool-start") {
    setMessages((prev) => [
      ...prev,
      {
        id: `tool-${event.toolCall.id}`,
        role: "tool",
        content: `${event.toolCall.name}(${JSON.stringify(event.toolCall.arguments)})`,
      },
    ]);
  }
}
