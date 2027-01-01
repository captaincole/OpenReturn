/*
 * Duvet-style formal verification overlay components for the Desktop LawReader:
 * section coverage summary bar, inline StatuteNumber highlights, and block status pills.
 */
import type {
  BlockCoverageEntry,
  NumberQuoteRef,
  SectionCoverageSummary,
} from "../../core/statuteCoverage";
import { highlightQuotedNumbers } from "../../viewModels/lawPage";

export { BlockCoverageDrawer } from "./LawCoverageDrawer";

const STATUS_BORDER: Record<BlockCoverageEntry["status"], string> = {
  cited: "#10b981",
  out_of_scope: "#94a3b8",
  uncovered: "#ef4444",
};

const STATUS_BG: Record<BlockCoverageEntry["status"], string> = {
  cited: "color-mix(in srgb, #10b981 8%, transparent)",
  out_of_scope: "color-mix(in srgb, #94a3b8 8%, transparent)",
  uncovered: "color-mix(in srgb, #ef4444 9%, transparent)",
};

export function blockOverlayStyle(
  coverage: BlockCoverageEntry | null,
  cited: boolean,
  showOverlay: boolean,
): Record<string, string> | undefined {
  if (!showOverlay || !coverage) {
    return cited ? { background: "var(--bg-active)" } : undefined;
  }
  return {
    borderLeft: `3px solid ${STATUS_BORDER[coverage.status]}`,
    background: cited ? "var(--bg-active)" : STATUS_BG[coverage.status],
  };
}

export function HighlightedText(props: { text: string; numbers: readonly NumberQuoteRef[] }) {
  const segments = highlightQuotedNumbers(props.text, props.numbers);
  return (
    <>
      {segments.map((segment, index) =>
        segment.number ? (
          <mark
            key={index}
            title={`${segment.number.name} = ${segment.number.value} (${segment.number.file}:${segment.number.line})`}
            className="rounded px-0.5 font-semibold"
            style={{ background: "rgba(250, 204, 21, 0.35)", color: "inherit" }}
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

export type CoverageBlockFilter = "all" | "cited" | "conflicts" | "out_of_scope";

const FILTER_OPTIONS: readonly (readonly [CoverageBlockFilter, string])[] = [
  ["all", "All"],
  ["cited", "Cited"],
  ["conflicts", "Conflicts"],
  ["out_of_scope", "Out of scope"],
];

export function SectionCoverageBar(props: {
  summary: SectionCoverageSummary;
  showOverlay: boolean;
  filter: CoverageBlockFilter;
  allExpanded: boolean;
  onToggle: () => void;
  onFilter: (filter: CoverageBlockFilter) => void;
  onToggleExpandAll: () => void;
}) {
  const { summary, showOverlay, filter, allExpanded, onToggle, onFilter, onToggleExpandAll } =
    props;
  const total = Math.max(1, summary.totalBlocks);
  const citedPct = (summary.citedBlocks / total) * 100;
  const oosPct = (summary.outOfScopeBlocks / total) * 100;
  const uncovPct = (summary.uncoveredBlocks / total) * 100;

  return (
    <div
      className="mt-3 rounded-xl border px-4 py-3 text-[13px]"
      style={{ background: "var(--bg-subtle)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Formal verification</span>
          <span style={{ color: "var(--text-secondary)" }}>
            {summary.citedBlocks} cited · {summary.outOfScopeBlocks} out of scope
            {summary.uncoveredBlocks > 0 ? ` · ${summary.uncoveredBlocks} uncovered` : ""}
            {summary.numberCount > 0 ? ` · ${summary.numberCount} verified numbers` : ""}
            {summary.conflictCount > 0 ? ` · ${summary.conflictCount} conflicts` : ""}
          </span>
          {summary.convertedModules.length > 0 && (
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: "rgba(16, 185, 129, 0.16)", color: "#059669" }}
            >
              StatuteNumber verified
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {showOverlay && (
            <button
              type="button"
              onClick={onToggleExpandAll}
              className="rounded-md border px-2.5 py-1 text-[12px] font-medium hover:bg-[var(--bg-hover)]"
              style={{ background: "var(--bg-canvas)" }}
            >
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            className="rounded-md border px-2.5 py-1 text-[12px] font-medium hover:bg-[var(--bg-hover)]"
            style={{ background: "var(--bg-canvas)" }}
          >
            {showOverlay ? "Hide overlay" : "Show overlay"}
          </button>
        </div>
      </div>
      <div
        className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full"
        style={{ background: "var(--border-subtle, #e2e8f0)" }}
      >
        <div style={{ width: `${citedPct}%`, background: "#10b981" }} />
        <div style={{ width: `${oosPct}%`, background: "#94a3b8" }} />
        <div style={{ width: `${uncovPct}%`, background: "#ef4444" }} />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11.5px]" style={{ color: "var(--text-tertiary)" }}>
          Modules: {summary.modules.join(", ")}
        </div>
        {showOverlay && (
          <div className="flex flex-wrap items-center gap-1 text-[11.5px]">
            {FILTER_OPTIONS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onFilter(key)}
                className="rounded-full border px-2 py-0.5 font-medium"
                style={
                  filter === key
                    ? { background: "var(--bg-active)", color: "var(--text-primary)" }
                    : { background: "var(--bg-canvas)", color: "var(--text-secondary)" }
                }
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function BlockCoverageBadges(props: {
  coverage: BlockCoverageEntry;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { coverage, expanded, onToggle } = props;
  const singleSummary =
    coverage.status === "cited" && coverage.clauses.length === 1
      ? coverage.clauses[0].summary
      : undefined;
  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11.5px]">
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium hover:opacity-90"
        style={{ background: "var(--bg-canvas)", color: "var(--text-secondary)" }}
      >
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ background: STATUS_BORDER[coverage.status] }}
        />
        {coverage.status === "cited" &&
          `${coverage.clauses.length} Dafny ${coverage.clauses.length === 1 ? "rule" : "rules"}`}
        {coverage.status === "out_of_scope" && "Out of scope"}
        {coverage.status === "uncovered" && "Uncovered"}
        {coverage.numbers.length > 0 && ` · ${coverage.numbers.length} num`}
        {coverage.conflicts.length > 0 && ` · ${coverage.conflicts.length} conflict`}
        <span>{expanded ? "▴" : "▾"}</span>
      </button>
      {!expanded && singleSummary && (
        <span className="min-w-0 truncate text-[12px]" style={{ color: "var(--text-secondary)" }}>
          {singleSummary}
        </span>
      )}
    </div>
  );
}
