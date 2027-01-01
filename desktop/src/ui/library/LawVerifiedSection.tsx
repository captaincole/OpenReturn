/*
 * Calm 2-column Interactive Reading Margins view for formally verified statute sections:
 * Primary text on the left (quiet editorial Statute prose OR continuous complexity-ordered
 * Dafny file), sticky attribution & dependent-statutes margin on the right.
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { dependentRegionsOf } from "../../core/dafnyDocument";
import {
  OUT_OF_SCOPE_META,
  shortCitation,
  type BlockCoverageEntry,
  type NumberQuoteRef,
} from "../../core/statuteCoverage";
import type { LawBlock, LawSection } from "../../viewModels/lawPage";
import {
  LawDafnyDocument,
  LawReadingMargin,
  type CoverageBlockFilter,
  type PrimaryMode,
} from "./LawCoverage";

const MUTED = { color: "var(--text-tertiary)" };

export function matchesCoverageFilter(
  coverage: BlockCoverageEntry | null,
  filter: CoverageBlockFilter,
): boolean {
  if (filter === "all") return true;
  if (!coverage) return false;
  if (filter === "cited") return coverage.status === "cited";
  if (filter === "conflicts") return coverage.conflicts.length > 0;
  if (filter === "out_of_scope") return coverage.status === "out_of_scope";
  return (
    coverage.status === "out_of_scope" &&
    coverage.outOfScope.some((item) => (item.category ?? "intake") === filter)
  );
}

export function defaultPinnedId(section: LawSection, mode: PrimaryMode): string | null {
  if (mode === "statute") {
    const citedTarget = section.blocks.find(
      (block) => block.cited && block.coverage?.status === "cited",
    );
    return (
      citedTarget?.blockId ??
      section.blocks.find((block) => block.coverage?.status === "cited")?.blockId ??
      section.blocks[0]?.blockId ??
      null
    );
  }
  const derived = section.dafnyDoc.sections.find((group) => group.id === "derived")?.regions;
  return derived?.[derived.length - 1]?.id ?? section.dafnyDoc.sections[0]?.regions[0]?.id ?? null;
}

function OutOfScopeRow(props: {
  block: LawBlock;
  isActive: boolean;
  expanded: boolean;
  renderParts: (block: LawBlock, numbers: readonly NumberQuoteRef[]) => ReactNode;
  onHover: (id: string | null) => void;
  onSelect: () => void;
  setRef: (node: HTMLDivElement | null) => void;
}) {
  const { block, isActive, expanded, renderParts, onHover, onSelect, setRef } = props;
  const first = block.coverage?.outOfScope[0];
  const catMeta = OUT_OF_SCOPE_META[first?.category ?? "intake"];
  const reason = block.coverage?.outOfScope.map((item) => item.reason).join(" ") ?? "";
  return (
    <div
      ref={setRef}
      role="button"
      tabIndex={0}
      onMouseEnter={() => onHover(block.blockId)}
      onMouseLeave={() => onHover(null)}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className="cursor-pointer rounded-r py-1.5 pr-2 pl-4 text-[12.5px] transition-colors hover:bg-[var(--bg-hover)]"
      style={{
        borderLeft: isActive
          ? "2px solid var(--accent, #4f46e5)"
          : "2px solid var(--border-subtle, #e2e8f0)",
        background: isActive
          ? "color-mix(in srgb, var(--accent, #4f46e5) 5%, transparent)"
          : undefined,
        color: "var(--text-secondary)",
      }}
    >
      <div className="flex items-baseline gap-2">
        <span className="shrink-0 font-mono text-[12px] font-medium">
          {shortCitation(block.citation)}
        </span>
        <span className="shrink-0 text-[11.5px]" style={MUTED}>
          · {catMeta.label}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px]" style={MUTED}>
          — {reason}
        </span>
        <span style={MUTED}>{expanded ? "▴" : "▾"}</span>
      </div>
      {expanded && (
        <div
          className="mt-2 space-y-1.5 text-[14px] leading-[1.68]"
          style={{ color: "var(--text-primary)" }}
        >
          {renderParts(block, [])}
        </div>
      )}
    </div>
  );
}

function EditorialCitedBlock(props: {
  block: LawBlock;
  isActive: boolean;
  isDependent: boolean;
  renderParts: (block: LawBlock, numbers: readonly NumberQuoteRef[]) => ReactNode;
  onHover: (id: string | null) => void;
  onPin: (id: string) => void;
  setRef: (node: HTMLDivElement | null) => void;
}) {
  const { block, isActive, isDependent, renderParts, onHover, onPin, setRef } = props;
  const activeNumbers = block.coverage?.numbers ?? [];
  const borderLeft = isActive
    ? "2px solid var(--accent, #4f46e5)"
    : isDependent
      ? "2px solid rgba(16, 185, 129, 0.7)"
      : "2px solid var(--border-subtle, rgba(100, 116, 139, 0.22))";
  const background = isActive
    ? "color-mix(in srgb, var(--accent, #4f46e5) 5%, transparent)"
    : undefined;

  return (
    <div>
      {block.versionHeading && (
        <h2 className="mt-6 text-[16px] font-semibold">{block.versionHeading}</h2>
      )}
      <div
        ref={setRef}
        title={block.citation}
        aria-current={block.cited ? "location" : undefined}
        onMouseEnter={() => onHover(block.blockId)}
        onMouseLeave={() => onHover(null)}
        onClick={() => onPin(block.blockId)}
        className="cursor-pointer space-y-1.5 rounded-r py-2.5 pr-3 pl-4 transition-colors hover:bg-[var(--bg-hover)]"
        style={{ borderLeft, background }}
      >
        <div className="flex items-baseline justify-between gap-2 text-[12px]" style={MUTED}>
          <span className="font-mono font-semibold">{shortCitation(block.citation)}</span>
          {isActive ? (
            <span style={{ color: "var(--accent, #4f46e5)" }}>In margin →</span>
          ) : isDependent ? (
            <span style={{ color: "#059669" }}>Dependent</span>
          ) : null}
        </div>
        {renderParts(block, activeNumbers)}
      </div>
    </div>
  );
}

function StatutePrimaryList(props: {
  blocks: readonly LawBlock[];
  activeId: string | null;
  depBlockIds: ReadonlySet<string>;
  expandedOos: ReadonlySet<string>;
  renderParts: (block: LawBlock, numbers: readonly NumberQuoteRef[]) => ReactNode;
  onHover: (id: string | null) => void;
  onPin: (id: string) => void;
  onToggleOos: (id: string) => void;
  setNodeRef: (blockId: string, node: HTMLDivElement | null, cited: boolean) => void;
}) {
  const {
    blocks,
    activeId,
    depBlockIds,
    expandedOos,
    renderParts,
    onHover,
    onPin,
    onToggleOos,
    setNodeRef,
  } = props;
  return (
    <article className="space-y-1.5 text-[15px] leading-[1.72]">
      {blocks.map((block) =>
        block.coverage?.status === "out_of_scope" ? (
          <OutOfScopeRow
            key={block.blockId}
            block={block}
            isActive={activeId === block.blockId}
            expanded={expandedOos.has(block.blockId)}
            renderParts={renderParts}
            onHover={onHover}
            onSelect={() => {
              onPin(block.blockId);
              onToggleOos(block.blockId);
            }}
            setRef={(node) => setNodeRef(block.blockId, node, block.cited)}
          />
        ) : (
          <EditorialCitedBlock
            key={block.blockId}
            block={block}
            isActive={activeId === block.blockId}
            isDependent={activeId !== block.blockId && depBlockIds.has(block.blockId)}
            renderParts={renderParts}
            onHover={onHover}
            onPin={onPin}
            setRef={(node) => setNodeRef(block.blockId, node, block.cited)}
          />
        ),
      )}
    </article>
  );
}

function useMarginSelection(
  section: LawSection,
  primaryMode: PrimaryMode,
  activeId: string | null,
) {
  const blocksById = useMemo(
    () => new Map(section.blocks.map((block) => [block.blockId, block])),
    [section.blocks],
  );
  const activeBlock = useMemo(() => {
    if (!activeId) return null;
    if (primaryMode === "statute") return blocksById.get(activeId) ?? null;
    const region = section.dafnyDoc.byId[activeId];
    return region?.statuteBlockId ? (blocksById.get(region.statuteBlockId) ?? null) : null;
  }, [activeId, primaryMode, blocksById, section.dafnyDoc]);
  const activeRegions = useMemo(() => {
    if (!activeId) return [];
    if (primaryMode === "statute") return section.dafnyDoc.byBlockId[activeId] ?? [];
    const region = section.dafnyDoc.byId[activeId];
    return region ? [region] : [];
  }, [activeId, primaryMode, section.dafnyDoc]);
  const deps = useMemo(
    () =>
      dependentRegionsOf(
        section.dafnyDoc,
        activeRegions.map((region) => region.id),
      ),
    [section.dafnyDoc, activeRegions],
  );
  const depRegionIds = useMemo(() => new Set(deps.map((item) => item.region.id)), [deps]);
  const depBlockIds = useMemo(
    () =>
      new Set(
        deps.map((item) => item.region.statuteBlockId).filter((id): id is string => id !== null),
      ),
    [deps],
  );
  return { blocksById, activeBlock, activeRegions, deps, depRegionIds, depBlockIds };
}

export function LawVerifiedSurface(props: {
  section: LawSection;
  primaryMode: PrimaryMode;
  filter: CoverageBlockFilter;
  pinnedId: string | null;
  onPin: (id: string | null) => void;
  onFilter: (filter: CoverageBlockFilter) => void;
  onTargetRef: (node: HTMLDivElement | null) => void;
  renderParts: (block: LawBlock, numbers: readonly NumberQuoteRef[]) => ReactNode;
}) {
  const { section, primaryMode, filter, pinnedId, onPin, onFilter, onTargetRef, renderParts } =
    props;
  const blockNodes = useRef(new Map<string, HTMLDivElement>());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [expandedOos, setExpandedOos] = useState<ReadonlySet<string>>(() => new Set());
  const activeId = hoveredId ?? pinnedId;
  const { blocksById, activeBlock, activeRegions, deps, depRegionIds, depBlockIds } =
    useMarginSelection(section, primaryMode, activeId);
  const visibleBlocks = section.blocks.filter((block) =>
    matchesCoverageFilter(block.coverage, filter),
  );

  const toggleOos = (blockId: string) =>
    setExpandedOos((prev) => {
      const next = new Set(prev);
      if (next.has(blockId)) next.delete(blockId);
      else next.add(blockId);
      return next;
    });

  const handleFocus = (targetId: string) => {
    setHoveredId(null);
    onPin(targetId);
    if (primaryMode === "statute") {
      onFilter("all");
      requestAnimationFrame(() =>
        blockNodes.current.get(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    }
  };

  return (
    <div className="mt-4 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-7">
        <div className="mb-2 flex items-center justify-between text-[11.5px]" style={MUTED}>
          <span className="font-medium">
            {primaryMode === "statute"
              ? `Statute · ${section.citation}`
              : `${section.dafnyDoc.fileName} (ordered by complexity)`}
          </span>
          <span>Hover to inspect · Click to pin</span>
        </div>
        {primaryMode === "statute" ? (
          <StatutePrimaryList
            blocks={visibleBlocks}
            activeId={activeId}
            depBlockIds={depBlockIds}
            expandedOos={expandedOos}
            renderParts={renderParts}
            onHover={setHoveredId}
            onPin={onPin}
            onToggleOos={toggleOos}
            setNodeRef={(blockId, node, cited) => {
              if (node) blockNodes.current.set(blockId, node);
              else blockNodes.current.delete(blockId);
              if (cited) onTargetRef(node);
            }}
          />
        ) : (
          <LawDafnyDocument
            doc={section.dafnyDoc}
            activeRegionId={activeId}
            dependentIds={depRegionIds}
            onHover={setHoveredId}
            onPin={onPin}
          />
        )}
      </div>

      <aside className="min-w-0 lg:sticky lg:top-4 lg:col-span-5 lg:border-l lg:pl-6">
        <div className="mb-3 flex items-center justify-between text-[11.5px]" style={MUTED}>
          <span className="font-medium">
            {primaryMode === "statute" ? "Dafny Attribution" : "Attributable Statute"}
          </span>
          <span>{hoveredId ? "Hover" : "Pinned"}</span>
        </div>
        <LawReadingMargin
          primaryMode={primaryMode}
          activeBlock={activeBlock}
          activeRegions={activeRegions}
          deps={deps}
          blocksById={blocksById}
          onFocus={handleFocus}
        />
      </aside>
    </div>
  );
}
