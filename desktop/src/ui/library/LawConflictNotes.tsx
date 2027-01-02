/*
 * Standardized 4-part conflict & ambiguity cards for the LawReader reading margin:
 *   1) Quick description
 *   2) Referenced statements (or one ambiguous statute text) with clickable statute links
 *   3) Scenario that changes
 *   4) Why we picked one version over the other
 */
import { useState } from "react";
import {
  humanizePolicyLabel,
  parseConflictSources,
  type ConflictRef,
  type ConflictSourceRef,
} from "../../core/statuteCoverage";

const CONFLICT_KIND_LABEL: Record<string, string> = {
  ambiguity: "Ambiguity",
  choice: "Ambiguity",
  partial_conflict: "Partial conflict",
  full_conflict: "Full conflict",
  effective_date: "Effective-date conflict",
  scrivener: "Scrivener's error",
};

function SourceLinks(props: {
  sources: readonly ConflictSourceRef[];
  onNavigate: (blockId: string) => void;
}) {
  const { sources, onNavigate } = props;
  if (sources.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {sources.map((source) =>
        source.isLaw && source.blockId ? (
          <button
            key={source.blockId}
            type="button"
            onClick={() => onNavigate(source.blockId!)}
            className="rounded px-1.5 py-0.5 font-mono text-[12px] font-medium hover:underline"
            style={{
              background: "color-mix(in srgb, var(--accent, #4f46e5) 10%, transparent)",
              color: "var(--accent, #4f46e5)",
            }}
          >
            {source.label}
          </button>
        ) : (
          <span
            key={source.label}
            className="rounded border px-1.5 py-0.5 text-[12px]"
            style={{ color: "var(--text-secondary)", background: "var(--bg-canvas)" }}
          >
            {source.label}
          </span>
        ),
      )}
    </span>
  );
}

function ConflictStatements(props: {
  isAmbiguity: boolean;
  chosenText: string;
  rejectedText: string;
  chosenSources: readonly ConflictSourceRef[];
  rejectedSources: readonly ConflictSourceRef[];
  onNavigate: (blockId: string) => void;
}) {
  const { isAmbiguity, chosenText, rejectedText, chosenSources, rejectedSources, onNavigate } =
    props;
  if (isAmbiguity) {
    const lawSources = [...chosenSources, ...rejectedSources].filter(
      (item, idx, arr) =>
        item.isLaw && arr.findIndex((other) => other.blockId === item.blockId) === idx,
    );
    const chosenNonLaw = chosenSources.filter((item) => !item.isLaw);
    return (
      <div className="space-y-1.5 border-y py-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
            Ambiguous text:
          </span>
          <SourceLinks sources={lawSources} onNavigate={onNavigate} />
        </div>
        <div style={{ color: "var(--text-secondary)" }}>
          <span className="font-medium" style={{ color: "var(--text-primary)" }}>
            Used:
          </span>{" "}
          {chosenText}
          {chosenNonLaw.length > 0 && (
            <span className="ml-1.5 inline-flex align-middle">
              <SourceLinks sources={chosenNonLaw} onNavigate={onNavigate} />
            </span>
          )}
        </div>
        <div style={{ color: "var(--text-secondary)" }}>
          <span className="font-medium" style={{ color: "var(--text-primary)" }}>
            Alternative:
          </span>{" "}
          {rejectedText}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2 border-y py-2">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="font-medium" style={{ color: "var(--text-primary)" }}>
            Used
          </span>
          <SourceLinks sources={chosenSources} onNavigate={onNavigate} />
        </div>
        <p className="m-0" style={{ color: "var(--text-secondary)" }}>
          {chosenText}
        </p>
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
            Other
          </span>
          <SourceLinks sources={rejectedSources} onNavigate={onNavigate} />
        </div>
        <p className="m-0" style={{ color: "var(--text-secondary)" }}>
          {rejectedText}
        </p>
      </div>
    </div>
  );
}

function ConflictCard(props: { conflict: ConflictRef; onNavigate: (blockId: string) => void }) {
  const { conflict, onNavigate } = props;
  const [expanded, setExpanded] = useState(false);
  const chosenSources = parseConflictSources(conflict.chosenSource);
  const rejectedSources = parseConflictSources(conflict.rejectedSource);
  const isAmbiguity = conflict.kind === "ambiguity" || conflict.kind === "choice";
  const chosenText = conflict.chosenStatement || humanizePolicyLabel(conflict.chosenLabel);
  const rejectedText = conflict.rejectedStatement || humanizePolicyLabel(conflict.rejectedLabel);
  const headline = conflict.summary || chosenText;

  return (
    <div
      className="rounded-r-lg border border-l-2 text-[13px] leading-relaxed"
      style={{
        borderLeftColor: "#d97706",
        background: "rgba(245, 158, 11, 0.06)",
      }}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full space-y-1 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)]"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span
            className="shrink-0 text-[12px] font-semibold tracking-wide whitespace-nowrap uppercase"
            style={{ color: "#b45309" }}
          >
            {CONFLICT_KIND_LABEL[conflict.kind] ?? conflict.kind.replaceAll("_", " ")}
          </span>
          <span className="flex min-w-0 items-baseline gap-2 text-[12px]">
            <span
              title={conflict.id}
              className="truncate font-mono"
              style={{ color: "var(--text-tertiary)" }}
            >
              {conflict.id}
            </span>
            <span className="shrink-0" style={{ color: "var(--text-secondary)" }}>
              {expanded ? "Hide ▴" : "Details ▾"}
            </span>
          </span>
        </div>
        <div className="font-medium">{headline}</div>
      </button>

      {expanded && (
        <div className="space-y-2.5 px-3.5 pb-3">
          <ConflictStatements
            isAmbiguity={isAmbiguity}
            chosenText={chosenText}
            rejectedText={rejectedText}
            chosenSources={chosenSources}
            rejectedSources={rejectedSources}
            onNavigate={onNavigate}
          />

          {conflict.whenScope && (
            <div style={{ color: "var(--text-secondary)" }}>
              <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                Scenario that changes:
              </span>{" "}
              {conflict.whenScope}
            </div>
          )}

          <div style={{ color: "var(--text-secondary)" }}>
            <span className="font-medium" style={{ color: "var(--text-primary)" }}>
              Why we picked this:
            </span>{" "}
            {conflict.reason}
          </div>
        </div>
      )}
    </div>
  );
}

export function ConflictNotes(props: {
  conflicts: readonly ConflictRef[];
  onNavigate: (blockId: string) => void;
}) {
  const { conflicts, onNavigate } = props;
  if (conflicts.length === 0) return null;
  return (
    <div className="mt-4 space-y-3">
      {conflicts.map((conflict) => (
        <ConflictCard key={conflict.id} conflict={conflict} onNavigate={onNavigate} />
      ))}
    </div>
  );
}
