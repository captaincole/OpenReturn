/* The Ask screen with no question open: what Canon does, samples, and the earlier questions. */
import type { AskThreadRecord } from "../../core/filingStore";

const SAMPLE_QUESTIONS = [
  "What is the 2025 single standard deduction for Federal vs California?",
  "Does California conform to the federal $10,000 SALT cap?",
  "When do I owe California's 2.5% early retirement distribution tax?",
];

export function AskIntro(props: { canonReady: boolean; onSample: (question: string) => void }) {
  return (
    <div>
      <div className="text-[20px] font-semibold">Ask a tax question</div>
      <p
        className="mt-1.5 text-[14.5px] leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        Canon answers from the IRS and California texts on this computer, and reads the law itself
        when those texts conflict. Each quote is checked before you see it.
        {!props.canonReady && " Connect a model for Canon in Settings first."}
      </p>
      <div className="mt-4 flex flex-col items-start gap-2">
        {SAMPLE_QUESTIONS.map((sample) => (
          <button key={sample} onClick={() => props.onSample(sample)} className="desktop-btn">
            {sample}
          </button>
        ))}
      </div>
    </div>
  );
}

export function EarlierQuestions(props: {
  threads: AskThreadRecord[];
  onOpen: (threadId: string) => void;
}) {
  return (
    <div>
      <div
        className="mb-2 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Earlier questions
      </div>
      <div className="overflow-hidden rounded-xl border">
        {props.threads.map((thread) => (
          <button
            key={thread.id}
            onClick={() => props.onOpen(thread.id)}
            className="block w-full truncate border-b px-4 py-2.5 text-left text-[14px] last:border-b-0 hover:bg-[var(--bg-hover)]"
          >
            {thread.title}
          </button>
        ))}
      </div>
    </div>
  );
}
