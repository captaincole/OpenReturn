/* Where the person writes a question, and picks the texts to search. */
import { useState } from "react";
import type { Jurisdiction } from "../../../../cade/src/mastra/canon/jurisdictions";

function jurisdictionsToSearch(federalOn: boolean, caOn: boolean): Jurisdiction[] {
  const out: Jurisdiction[] = [];
  if (federalOn) out.push("federal");
  if (caOn) out.push("CA");
  return out.length > 0 ? out : ["federal", "CA"];
}

function SearchSwitch(props: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        checked={props.on}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

export function QuestionForm(props: {
  question: string;
  onQuestion: (question: string) => void;
  busy: boolean;
  canonReady: boolean;
  onAsk: (question: string, jurisdictions: Jurisdiction[]) => void;
}) {
  const { question, onQuestion, busy, canonReady } = props;
  const [federalOn, setFederalOn] = useState(true);
  const [caOn, setCaOn] = useState(true);

  function submitQuestion(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || busy || !canonReady) return;
    onQuestion("");
    props.onAsk(trimmed, jurisdictionsToSearch(federalOn, caOn));
  }

  return (
    <form onSubmit={submitQuestion} className="px-8 pt-2 pb-5">
      <div className="mx-auto max-w-[740px]">
        <div
          className="flex items-center gap-2.5 rounded-xl border p-2 shadow-sm"
          style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        >
          <input
            value={question}
            onChange={(event) => onQuestion(event.target.value)}
            placeholder="Ask a federal or California tax question…"
            className="h-9 flex-1 bg-transparent px-2 text-[15px] outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <button
            type="submit"
            disabled={busy || !canonReady || !question.trim()}
            className="desktop-btn desktop-btn-primary h-9 px-4"
          >
            {busy ? "Researching…" : "Ask Canon"}
          </button>
        </div>
        <div
          className="mt-2.5 flex flex-wrap items-center gap-5 px-2 text-[13px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <span>Search in:</span>
          <SearchSwitch label="Federal (IRS)" on={federalOn} onChange={setFederalOn} />
          <SearchSwitch label="California (FTB)" on={caOn} onChange={setCaOn} />
        </div>
      </div>
    </form>
  );
}
