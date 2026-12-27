import type { ReviewRunRecord, StoredDecisionRow } from "../../core/filingStore";
import { formatValuePreview, verdictMeta } from "../format";
import { LawCitation } from "../LawCitation";

function VerdictNote(props: { decision: StoredDecisionRow; onOpenLaw: (blockId: string) => void }) {
  const { decision, onOpenLaw } = props;
  return (
    <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
      <div className="text-[11.5px] font-semibold uppercase" style={{ color: "var(--accent-fg)" }}>
        Canon Verdict Note
      </div>
      <div className="mt-1 text-[13.5px] leading-relaxed">{decision.verdictReason}</div>
      {decision.authorityCitations?.map((citation) => (
        <div
          key={citation.blockId}
          className="mt-2 border-t pt-2 text-[13px] leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          {citation.quote && <div>&ldquo;{citation.quote}&rdquo;</div>}
          <div className="font-mono text-[11.5px] break-all">
            <LawCitation blockId={citation.blockId} onOpen={onOpenLaw}>
              {citation.blockId}
            </LawCitation>
          </div>
        </div>
      ))}
    </div>
  );
}

function AuditTrail({ steps }: { steps: ReviewRunRecord["steps"] }) {
  return (
    <div className="space-y-2.5 border-t pt-4">
      <div
        className="text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Audit Trail
      </div>
      {steps.map((step) => (
        <div
          key={step.id}
          className="rounded-lg border p-3 font-mono text-[12px]"
          style={{ background: "var(--bg-canvas)" }}
        >
          <div className="flex justify-between font-semibold">
            <span>{step.stepKind}</span>
            <span style={{ color: "var(--text-tertiary)" }}>{step.durationMs} ms</span>
          </div>
          <div className="mt-1 line-clamp-4 break-all" style={{ color: "var(--text-secondary)" }}>
            {JSON.stringify(step.output)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Ledger Decision Canon Audit Inspector */
export function DecisionInspector(props: {
  decision: StoredDecisionRow;
  reviewRuns: ReviewRunRecord[];
  reviewing: boolean;
  /** Canon has a judge model and the reference library. */
  canonReady: boolean;
  onReview: () => void;
  onOpenLaw: (blockId: string) => void;
}) {
  const { decision, reviewRuns, reviewing, canonReady, onReview, onOpenLaw } = props;
  const badge = verdictMeta(decision.verdict);
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <span
          className="text-[12px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Decision Inspector
        </span>
        <span
          className="rounded-md px-2 py-0.5 text-[12px] font-medium"
          style={{ background: badge.bg, color: badge.fg }}
        >
          {badge.label}
        </span>
      </div>

      <div className="space-y-4 text-[14px]">
        <div>
          <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            Key
          </div>
          <div className="mt-0.5 font-mono text-[13px] font-medium break-all">
            {decision.decisionKey}
          </div>
        </div>
        <div>
          <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            Value
          </div>
          <div className="mt-0.5 font-semibold">{formatValuePreview(decision.decision)}</div>
        </div>
        <div>
          <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            Cade Rationale
          </div>
          <div className="mt-0.5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {decision.rationale}
          </div>
        </div>
        {decision.verdictReason && <VerdictNote decision={decision} onOpenLaw={onOpenLaw} />}

        <button
          onClick={onReview}
          disabled={reviewing || !canonReady || decision.verdict === "pending"}
          className="desktop-btn desktop-btn-primary w-full"
        >
          {reviewing ? "Running Canon Audit…" : "Run Canon Grounding Review"}
        </button>

        {reviewRuns.length > 0 && <AuditTrail steps={reviewRuns[0].steps} />}
      </div>
    </>
  );
}
