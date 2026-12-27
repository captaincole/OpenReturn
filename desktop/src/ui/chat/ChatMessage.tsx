/* One line of the conversation: a tool call, the person's words, or Cade's reply. */
import type { DisplayMsg } from "../../core/state/conversationMessages";
import { Markdown } from "../Markdown";

export function ChatMessage(props: {
  message: DisplayMsg;
  show: (text: string) => string;
  busy: boolean;
  onOpenDocument: (documentId: string) => void;
}) {
  const { message, busy } = props;
  if (message.role === "tool") {
    return (
      <div
        className="flex items-center gap-2.5 rounded-lg border px-3.5 py-2 font-mono text-[12.5px]"
        style={{ background: "var(--bg-panel)", color: "var(--text-secondary)" }}
      >
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--accent)" }} />
        <span className="truncate">{props.show(message.content).slice(0, 140)}</span>
      </div>
    );
  }
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div
          className="max-w-[82%] rounded-2xl border px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap"
          style={{ background: "var(--bg-panel)", borderColor: "var(--border-hairline)" }}
        >
          {message.content}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <div className="text-[13px] font-semibold" style={{ color: "var(--accent-fg)" }}>
        Cade
      </div>
      <Markdown show={props.show} onOpenDocument={props.onOpenDocument}>
        {message.content || (busy ? "Thinking…" : "")}
      </Markdown>
    </div>
  );
}
