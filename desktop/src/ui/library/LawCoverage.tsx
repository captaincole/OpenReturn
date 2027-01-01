/*
 * Duvet-style formal verification controls and inline StatuteNumber highlights for LawReader:
 * compact section header bar (with Primary Statute <-> Dafny flip and OutOfScope category filters)
 * plus verbatim yellow quote highlighting.
 */
import {
  OUT_OF_SCOPE_CATEGORIES,
  OUT_OF_SCOPE_META,
  type NumberQuoteRef,
  type OutOfScopeCategory,
  type SectionCoverageSummary,
} from "../../core/statuteCoverage";
import { highlightQuotedNumbers } from "../../viewModels/lawPage";
import type { PrimaryMode } from "./LawReadingMargin";

export { LawDafnyDocument } from "./LawDafnyDocument";
export { LawReadingMargin, type PrimaryMode } from "./LawReadingMargin";

export type CoverageBlockFilter =
  "all" | "cited" | "conflicts" | "out_of_scope" | OutOfScopeCategory;

export function HighlightedText(props: { text: string; numbers: readonly NumberQuoteRef[] }) {
  const segments = highlightQuotedNumbers(props.text, props.numbers);
  return (
    <>
      {segments.map((segment, index) =>
        segment.number ? (
          <mark
            key={index}
            title={`${segment.number.name} = ${segment.number.value} (${segment.number.file}:${segment.number.line})`}
            className="rounded px-0.5 font-medium"
            style={{ background: "rgba(250, 204, 21, 0.28)", color: "inherit" }}
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

function filterOptionsFor(
  summary: SectionCoverageSummary,
  oosCounts: Readonly<Record<OutOfScopeCategory, number>>,
): Array<[CoverageBlockFilter, string]> {
  const options: Array<[CoverageBlockFilter, string]> = [
    ["cited", `Verified (${summary.citedBlocks})`],
    ["all", `All (${summary.totalBlocks})`],
  ];
  for (const cat of OUT_OF_SCOPE_CATEGORIES) {
    if (oosCounts[cat] > 0)
      options.push([cat, `${OUT_OF_SCOPE_META[cat].label} (${oosCounts[cat]})`]);
  }
  if (summary.conflictCount > 0)
    options.push(["conflicts", `Conflicts (${summary.conflictCount})`]);
  return options;
}

export function SectionCoverageBar(props: {
  summary: SectionCoverageSummary;
  outOfScopeCounts: Readonly<Record<OutOfScopeCategory, number>>;
  showOverlay: boolean;
  primaryMode: PrimaryMode;
  filter: CoverageBlockFilter;
  onToggleOverlay: () => void;
  onFlipPrimary: () => void;
  onFilter: (filter: CoverageBlockFilter) => void;
}) {
  const {
    summary,
    outOfScopeCounts,
    showOverlay,
    primaryMode,
    filter,
    onToggleOverlay,
    onFlipPrimary,
    onFilter,
  } = props;
  const options = filterOptionsFor(summary, outOfScopeCounts);

  return (
    <div className="mt-3 space-y-2.5 border-b pb-3 text-[12.5px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-2"
          style={{ color: "var(--text-secondary)" }}
        >
          <span>
            {summary.citedBlocks} verified · {summary.outOfScopeBlocks} out of scope
            {summary.uncoveredBlocks > 0 ? ` · ${summary.uncoveredBlocks} uncovered` : ""}
            {summary.numberCount > 0 ? ` · ${summary.numberCount} numbers` : ""}
          </span>
          <span style={{ color: "var(--text-tertiary)" }}>· {summary.modules.join(", ")}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showOverlay && (
            <button
              type="button"
              onClick={onFlipPrimary}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium hover:bg-[var(--bg-hover)]"
              style={{ background: "var(--bg-canvas)" }}
            >
              <span style={{ color: "var(--text-tertiary)" }}>Primary:</span>
              <span className="font-semibold">
                {primaryMode === "statute" ? "Statute → Dafny" : "Dafny → Statute"}
              </span>
              <span aria-hidden="true" style={{ color: "var(--accent, #4f46e5)" }}>
                ⇄
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOverlay}
            className="rounded-lg border px-2.5 py-1 text-[12px] font-medium hover:bg-[var(--bg-hover)]"
            style={{ background: "var(--bg-canvas)" }}
          >
            {showOverlay ? "Hide margins" : "Show verification"}
          </button>
        </div>
      </div>

      {showOverlay && primaryMode === "statute" && (
        <div className="flex flex-wrap items-center gap-1 text-[12px]">
          {options.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onFilter(key)}
              className="rounded-md px-2 py-0.5 font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={
                filter === key
                  ? {
                      background: "var(--bg-active)",
                      color: "var(--text-primary)",
                    }
                  : { color: "var(--text-secondary)" }
              }
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
