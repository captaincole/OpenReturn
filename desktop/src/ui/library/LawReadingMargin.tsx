/*
 * Sticky interactive reading margin paired beside the primary Statute or Dafny column.
 * Shows the directly attributable counterpart (Dafny clause, Out-of-Scope category/reason,
 * or verbatim statute prose), conflict callouts, and a shrinkable dependent-statutes list.
 */
import { useState } from "react";
import type { DafnyRegion, DependentStatuteItem } from "../../core/dafnyDocument";
import {
  humanizePolicyLabel,
  OUT_OF_SCOPE_META,
  shortCitation,
  type ConflictRef,
  type NumberQuoteRef,
  type OutOfScopeCategory,
} from "../../core/statuteCoverage";
import type { LawBlock } from "../../viewModels/lawPage";
import { DafnyCodeBlock } from "./dafnyHighlight";
import { HighlightedText } from "./LawCoverage";

export type PrimaryMode = "statute" | "dafny";

function formatNumberPill(value: number, printed: string): string {
  const formatted = value.toLocaleString("en-US");
  if (/percent|%/i.test(printed)) return `${formatted}%`;
  if (printed.includes("$")) return `$${formatted}`;
  return formatted;
}

function blockPlainText(block: LawBlock): string {
  return block.parts
    .map((part) =>
      part.kind === "table"
        ? part.rows.map((cells) => cells.join(" | ")).join("\n")
        : part.line.text,
    )
    .join("\n");
}

const CONFLICT_KIND_LABEL: Record<string, string> = {
  ambiguity: "Interpretation note",
  partial_conflict: "Statute vs. IRS form note",
  effective_date: "Effective-date note",
};

function ConflictNotes({ conflicts }: { conflicts: readonly ConflictRef[] }) {
  if (conflicts.length === 0) return null;
  return (
    <div className="mt-4 space-y-3">
      {conflicts.map((conflict) => (
        <div
          key={conflict.id}
          className="space-y-2 rounded-r-lg border border-l-2 px-3.5 py-3 text-[13px] leading-relaxed"
          style={{
            borderLeftColor: "#d97706",
            background: "rgba(245, 158, 11, 0.06)",
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold">
              {CONFLICT_KIND_LABEL[conflict.kind] ?? conflict.kind.replaceAll("_", " ")}
            </span>
            <span className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              {conflict.id}
            </span>
          </div>
          <div style={{ color: "var(--text-secondary)" }}>
            <span className="font-medium" style={{ color: "var(--text-primary)" }}>
              Rule used:
            </span>{" "}
            {humanizePolicyLabel(conflict.chosenLabel)} (instead of{" "}
            {humanizePolicyLabel(conflict.rejectedLabel)})
          </div>
          {conflict.whenScope && (
            <div style={{ color: "var(--text-secondary)" }}>
              <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                Applies when:
              </span>{" "}
              {conflict.whenScope}
            </div>
          )}
          <p className="m-0" style={{ color: "var(--text-secondary)" }}>
            {conflict.reason}
          </p>
        </div>
      ))}
    </div>
  );
}

function NumberPills({ numbers }: { numbers: readonly NumberQuoteRef[] }) {
  if (numbers.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 text-[12px]">
      {numbers.map((item) => (
        <span
          key={`${item.moduleName}:${item.name}`}
          title={`${item.file}:${item.line} · "${item.printed}"`}
          className="inline-flex items-center gap-1 rounded border px-2 py-0.5"
          style={{ background: "var(--bg-subtle)" }}
        >
          <span
            className="rounded px-1 font-mono font-semibold"
            style={{ background: "rgba(250, 204, 21, 0.32)" }}
          >
            {formatNumberPill(item.value, item.printed)}
          </span>
          <code style={{ color: "var(--text-secondary)" }}>{item.name}</code>
        </span>
      ))}
    </div>
  );
}

function DependentStatutesList(props: {
  deps: readonly DependentStatuteItem[];
  blocksById: ReadonlyMap<string, LawBlock>;
  primaryMode: PrimaryMode;
  onFocus: (targetId: string) => void;
}) {
  const { deps, blocksById, primaryMode, onFocus } = props;
  const [listOpen, setListOpen] = useState(true);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  if (deps.length === 0) return null;

  const toggleItem = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section className="space-y-2 border-t pt-4">
      <button
        type="button"
        onClick={() => setListOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-[12px] font-medium hover:opacity-80"
        style={{ color: "var(--text-secondary)" }}
      >
        <span className="flex items-center gap-1.5">
          <span>{listOpen ? "▾" : "▸"}</span>
          <span>Dependent statutes ({deps.length})</span>
        </span>
        <span>{listOpen ? "Shrink" : "Expand"}</span>
      </button>

      {listOpen && (
        <div className="space-y-1 pt-0.5">
          {deps.map(({ region, depth }) => {
            const block = region.statuteBlockId ? blocksById.get(region.statuteBlockId) : undefined;
            if (!block) return null;
            const open = expanded.has(region.id);
            const focusTarget = primaryMode === "statute" ? block.blockId : region.id;
            const nums = block.coverage?.numbers ?? [];
            return (
              <div key={region.id} className={depth > 1 ? "ml-3 border-l pl-3" : undefined}>
                <div className="border-b py-1.5 last:border-b-0">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <button
                      type="button"
                      onClick={() => toggleItem(region.id)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:opacity-80"
                    >
                      <span style={{ color: "var(--text-tertiary)" }}>{open ? "▾" : "▸"}</span>
                      <span className="shrink-0 font-mono font-semibold">
                        {shortCitation(block.citation)}
                      </span>
                      <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                        {region.title}
                      </span>
                      {nums.map((num) => (
                        <span
                          key={num.name}
                          className="shrink-0 rounded px-1 font-mono text-[12px] font-semibold"
                          style={{ background: "rgba(250, 204, 21, 0.32)" }}
                        >
                          {formatNumberPill(num.value, num.printed)}
                        </span>
                      ))}
                    </button>
                    <button
                      type="button"
                      onClick={() => onFocus(focusTarget)}
                      className="shrink-0 text-[12px] hover:underline"
                      style={{ color: "var(--accent, #4f46e5)" }}
                    >
                      Focus
                    </button>
                  </div>
                  {open && (
                    <div className="mt-2 space-y-2.5 pl-4">
                      <p className="m-0 text-[14px] leading-[1.72] whitespace-pre-line">
                        <HighlightedText text={blockPlainText(block)} numbers={nums} />
                      </p>
                      {primaryMode === "statute" && (
                        <DafnyCodeBlock code={region.code} constants={region.constants} />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function OutOfScopeMargin({ block }: { block: LawBlock }) {
  const entries = block.coverage?.outOfScope ?? [];
  const primaryCat: OutOfScopeCategory = entries[0]?.category ?? "intake";
  const meta = OUT_OF_SCOPE_META[primaryCat];
  return (
    <div className="space-y-3">
      <div>
        <div className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
          {shortCitation(block.citation)} · Out of scope
        </div>
        <h2 className="mt-1 text-[14px] font-semibold">{meta.label}</h2>
        <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {meta.description}
        </p>
      </div>
      {entries.length > 0 && (
        <div
          className="space-y-2.5 rounded-lg border px-3.5 py-3 text-[13px] leading-relaxed"
          style={{ background: "var(--bg-subtle)" }}
        >
          {entries.map((entry, index) => (
            <div
              key={`${entry.moduleName}:${entry.reason}`}
              className={index > 0 ? "border-t pt-2.5" : undefined}
            >
              <p className="m-0">{entry.reason}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatutePrimaryMargin(props: {
  activeBlock: LawBlock | null;
  activeRegions: readonly DafnyRegion[];
  deps: readonly DependentStatuteItem[];
  blocksById: ReadonlyMap<string, LawBlock>;
  onFocus: (targetId: string) => void;
}) {
  const { activeBlock, activeRegions, deps, blocksById, onFocus } = props;
  if (!activeBlock || !activeBlock.coverage) {
    return (
      <div className="py-6 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
        Hover or click any paragraph on the left to inspect its Dafny rule or out-of-scope note.
      </div>
    );
  }
  if (activeBlock.coverage.status === "out_of_scope") {
    return <OutOfScopeMargin block={activeBlock} />;
  }
  const lead = activeRegions[0];
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div>
          <div className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            {shortCitation(activeBlock.citation)}
            {lead ? ` · ${lead.file}:${lead.line}` : ""}
          </div>
          <h2 className="mt-0.5 text-[14px] font-semibold">
            {lead?.title ?? shortCitation(activeBlock.citation)}
          </h2>
        </div>
        <NumberPills numbers={activeBlock.coverage.numbers} />
        {activeRegions.map((region) => (
          <DafnyCodeBlock key={region.id} code={region.code} constants={region.constants} />
        ))}
        <ConflictNotes conflicts={activeBlock.coverage.conflicts} />
        {activeBlock.coverage.outOfScope.length > 0 && (
          <div className="border-t pt-3">
            <OutOfScopeMargin block={activeBlock} />
          </div>
        )}
      </div>
      <DependentStatutesList
        deps={deps}
        blocksById={blocksById}
        primaryMode="statute"
        onFocus={onFocus}
      />
    </div>
  );
}

function DafnyPrimaryMargin(props: {
  activeBlock: LawBlock | null;
  region: DafnyRegion | undefined;
  deps: readonly DependentStatuteItem[];
  blocksById: ReadonlyMap<string, LawBlock>;
  onFocus: (targetId: string) => void;
}) {
  const { activeBlock, region, deps, blocksById, onFocus } = props;
  if (!region) {
    return (
      <div className="py-6 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
        Hover or click any declaration in the Dafny file to inspect its backing statute.
      </div>
    );
  }
  const numbers = activeBlock?.coverage?.numbers ?? [];
  const highlightList =
    region.highlightQuote && !numbers.some((num) => num.printed === region.highlightQuote)
      ? [
          ...numbers,
          {
            name: region.title,
            value: 0,
            printed: region.highlightQuote,
            moduleName: "",
            file: region.file,
            line: region.line,
          },
        ]
      : numbers;

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div>
          <div className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            {region.citation} · line {region.line}
          </div>
          <h2 className="mt-0.5 text-[14px] font-semibold">{region.title}</h2>
        </div>
        {activeBlock && (
          <p className="m-0 text-[14px] leading-[1.72] whitespace-pre-line">
            <HighlightedText text={blockPlainText(activeBlock)} numbers={highlightList} />
          </p>
        )}
        <NumberPills numbers={numbers} />
        <ConflictNotes conflicts={activeBlock?.coverage?.conflicts ?? []} />
      </div>
      <DependentStatutesList
        deps={deps}
        blocksById={blocksById}
        primaryMode="dafny"
        onFocus={onFocus}
      />
    </div>
  );
}

export function LawReadingMargin(props: {
  primaryMode: PrimaryMode;
  activeBlock: LawBlock | null;
  activeRegions: readonly DafnyRegion[];
  deps: readonly DependentStatuteItem[];
  blocksById: ReadonlyMap<string, LawBlock>;
  onFocus: (targetId: string) => void;
}) {
  const { primaryMode, activeBlock, activeRegions, deps, blocksById, onFocus } = props;
  return primaryMode === "statute" ? (
    <StatutePrimaryMargin
      activeBlock={activeBlock}
      activeRegions={activeRegions}
      deps={deps}
      blocksById={blocksById}
      onFocus={onFocus}
    />
  ) : (
    <DafnyPrimaryMargin
      activeBlock={activeBlock}
      region={activeRegions[0]}
      deps={deps}
      blocksById={blocksById}
      onFocus={onFocus}
    />
  );
}
