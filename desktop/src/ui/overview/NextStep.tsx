import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { NavSection } from "../../viewModels/sections";
import { returnStatus, UNFINISHED_NOTE } from "../format";

/** Readings on the document shelf that this return has not taken. */
export function DocumentsToUse(props: {
  documentsToUse: number;
  onNavigate: (section: NavSection) => void;
}) {
  const { documentsToUse, onNavigate } = props;
  return (
    <div
      className="mb-4 flex items-center justify-between gap-4 rounded-xl border p-4"
      style={{ background: "var(--bg-active)" }}
    >
      <div className="text-[14.5px]">
        Your documents hold {documentsToUse} {documentsToUse === 1 ? "reading" : "readings"} for
        this tax year that this return has not used.
      </div>
      <button
        onClick={() => onNavigate("documents")}
        className="desktop-btn desktop-btn-primary shrink-0"
      >
        Review and add them
      </button>
    </div>
  );
}

/** The one next step */
export function NextStep(props: {
  summary: EngineEvaluationSummary | null;
  /** How many questions wait for the person. */
  openQuestions: number;
  stillNeeded: number;
  onNavigate: (section: NavSection) => void;
}) {
  const { summary, openQuestions, stillNeeded, onNavigate } = props;
  const unfinished = returnStatus(summary) === "Unfinished";
  return (
    <div
      className="mb-7 flex items-center justify-between gap-4 rounded-xl border p-4"
      style={{ background: "var(--bg-panel)" }}
    >
      <div>
        <div className="text-[15px] font-semibold">
          {summary?.readyToFile
            ? "This return is ready for review."
            : unfinished
              ? UNFINISHED_NOTE
              : stillNeeded > 0
                ? `Cade still needs ${stillNeeded} answers for this return.`
                : "Cade is ready to continue this return."}
        </div>
        <div className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
          {openQuestions > 0
            ? `${openQuestions} open ${openQuestions === 1 ? "question waits" : "questions wait"} for you. `
            : ""}
          {unfinished
            ? "Continue with Cade to see what is missing."
            : "Cade asks one thing at a time; you can also add a document."}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button onClick={() => onNavigate("ledger")} className="desktop-btn">
          See what is recorded
        </button>
        <button onClick={() => onNavigate("chat")} className="desktop-btn desktop-btn-primary">
          Continue with Cade
        </button>
      </div>
    </div>
  );
}
