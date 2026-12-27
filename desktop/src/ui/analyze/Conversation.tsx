/* The questions about one studied return, with Cade's answers. */
import { useEffect, useRef, useState } from "react";
import type { StudyMessage } from "../../core/returnStudy";
import { Markdown } from "../Markdown";

const SAMPLE_QUESTIONS = [
  "Where did the income come from?",
  "Why is the total tax what it is?",
  "Which deductions did they take?",
  "What stands out on this return?",
];

export function Conversation(props: {
  messages: StudyMessage[];
  answering: string | null;
  error: string | null;
  onAsk: (question: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const busy = props.answering !== null;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [props.messages.length, props.answering]);

  function send(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setDraft("");
    props.onAsk(text);
  }

  return (
    <section className="space-y-4">
      <h2
        className="text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Ask Cade about this return
      </h2>
      {props.messages.length === 0 && !busy && (
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((question) => (
            <button
              key={question}
              onClick={() => send(question)}
              className="desktop-btn h-8 px-3 text-[13px]"
            >
              {question}
            </button>
          ))}
        </div>
      )}
      {props.messages.map((message) =>
        message.role === "user" ? (
          <div key={message.id} className="flex justify-end">
            <div
              className="max-w-[82%] rounded-2xl border px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap"
              style={{ background: "var(--bg-panel)" }}
            >
              {message.content}
            </div>
          </div>
        ) : (
          <Markdown key={message.id}>{message.content}</Markdown>
        ),
      )}
      {busy &&
        (props.answering ? (
          <Markdown>{props.answering}</Markdown>
        ) : (
          <div className="text-[15px]" style={{ color: "var(--text-tertiary)" }}>
            Cade looks at the facts of the return…
          </div>
        ))}
      {props.error && (
        <p className="text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
          {props.error}
        </p>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(draft);
            }
          }}
          rows={2}
          placeholder="Ask about a line, a form, or the whole return"
          className="min-h-[52px] flex-1 resize-none rounded-xl border px-3.5 py-2.5 text-[15px] outline-none"
          style={{ background: "var(--bg-panel)" }}
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          className="desktop-btn desktop-btn-primary"
        >
          Ask
        </button>
      </form>
      <div ref={end} />
    </section>
  );
}
