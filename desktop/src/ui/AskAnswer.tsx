/* One answered question: the answer, the texts that disagree, and each quote it stands on. */
import type { AskTurn } from "../core/askTurn";
import { Markdown } from "./Markdown";

type Citation = AskTurn["citations"][number];
type Conflict = AskTurn["conflicts"][number];

const COVERAGE_WORDS = {
  covered: "Answered",
  partial: "Partly answered",
  not_covered: "Not in the library",
} as const;

/** "26 U.S.C. § 469(g)(1)", or "2025 Form 540 Booklet, § Who Must File, p. 6". */
function sourceOf(citation: Citation): string {
  if (citation.citation) return citation.citation;
  const parts = [citation.documentTitle];
  if (citation.sectionHeading && citation.sectionHeading !== "(Preamble)")
    parts.push(`§ ${citation.sectionHeading}`);
  if (citation.format !== "html") parts.push(`p. ${citation.pageNum}`);
  return parts.join(", ");
}

function CitationCard({ citation }: { citation: Citation }) {
  return (
    <div
      className="rounded-xl border px-4 py-3 text-[13.5px]"
      style={{ background: "var(--bg-panel)" }}
    >
      <div className="font-semibold" style={{ color: "var(--accent-fg)" }}>
        [{citation.n}] {sourceOf(citation)}
      </div>
      <div className="mt-1 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        &ldquo;{citation.quote}&rdquo;
      </div>
    </div>
  );
}

function ConflictCard({ conflict }: { conflict: Conflict }) {
  return (
    <div
      className="rounded-xl border px-4 py-3 text-[13.5px]"
      style={{ background: "var(--warning-bg)" }}
    >
      <div className="font-semibold" style={{ color: "var(--warning-fg)" }}>
        Two official texts disagree
      </div>
      <div className="mt-1">{conflict.note}</div>
      {[conflict.a, conflict.b].map((side) => (
        <div key={side.blockId} className="mt-1.5" style={{ color: "var(--text-secondary)" }}>
          &ldquo;{side.quote}&rdquo; ({side.citation ?? side.blockId})
        </div>
      ))}
    </div>
  );
}

function AnswerMeta({ turn }: { turn: AskTurn }) {
  const seconds = Math.round((turn.durationMs ?? 0) / 1000);
  return (
    <div className="flex items-center gap-2.5 text-[12.5px]">
      <span
        className="rounded-md px-2 py-0.5 font-semibold"
        style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
      >
        {turn.coverage ? COVERAGE_WORDS[turn.coverage] : "Answered"}
      </span>
      <span style={{ color: "var(--text-tertiary)" }}>
        {turn.jurisdictions.join(" + ")} · {turn.citations.length} checked quotes · {seconds} s
      </span>
    </div>
  );
}

export function AskAnswer({ turn }: { turn: AskTurn }) {
  if (turn.status === "failed")
    return (
      <article className="space-y-3 border-b pb-6 last:border-b-0">
        <div className="text-[17px] font-semibold">{turn.question}</div>
        <div className="text-[14px]" style={{ color: "var(--danger-fg)" }}>
          {turn.error}
        </div>
      </article>
    );
  return (
    <article className="space-y-3 border-b pb-6 last:border-b-0">
      <div className="text-[17px] font-semibold">{turn.question}</div>
      <AnswerMeta turn={turn} />
      <Markdown>{turn.answer ?? ""}</Markdown>
      {turn.missingDocuments.length > 0 && (
        <div className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
          Not in the library: {turn.missingDocuments.join(", ")}
        </div>
      )}
      <div className="space-y-2 pt-2">
        {turn.conflicts.map((conflict) => (
          <ConflictCard key={`${conflict.a.blockId}-${conflict.b.blockId}`} conflict={conflict} />
        ))}
        {turn.citations.map((citation) => (
          <CitationCard key={citation.n} citation={citation} />
        ))}
      </div>
    </article>
  );
}
