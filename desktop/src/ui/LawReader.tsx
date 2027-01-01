/*
 * The law, one page at a time: a level of the table of contents, or a whole section with
 * each line indented by its level. A cited subdivision is marked and scrolled to.
 */
import { useEffect, useRef, useState } from "react";
import type { LawPlace, LawSource, LawToc } from "../canonHost/lawReader";
import type { LawPart } from "../core/lawLines";
import type {
  BlockCoverageEntry,
  NumberQuoteRef,
  SectionCoverageSummary,
} from "../core/statuteCoverage";
import type { LawReaderState, LawSection } from "../viewModels/lawPage";
import {
  BlockCoverageBadges,
  BlockCoverageDrawer,
  blockOverlayStyle,
  HighlightedText,
  SectionCoverageBar,
  type CoverageBlockFilter,
} from "./library/LawCoverage";

const SOURCE_TITLE: Record<LawSource, string> = {
  statute: "Internal Revenue Code",
  regulations: "Treasury Regulations",
  california: "California Revenue and Taxation Code",
};
/* California adopts the Code as of a fixed date (§ 17024.5); the library's Code is newer. */
const CONFORMITY_NOTE =
  "California follows the Internal Revenue Code as of a fixed date, with its own changes (§ 17024.5). A federal rule enacted after that date may not apply in California.";

const INDENT_REM = 1.5;
const MUTED = { color: "var(--text-tertiary)" };

type Go = (place: LawPlace) => void;

function Crumbs(props: {
  source: LawSource;
  levels: { node: string; heading: string }[];
  onGo: Go;
}) {
  const { source, levels, onGo } = props;
  const crumbs = [{ node: undefined, heading: SOURCE_TITLE[source] }, ...levels];
  return (
    <nav aria-label="Contents" className="text-[12.5px]" style={MUTED}>
      {crumbs.map(({ node, heading }, index) => (
        <span key={node ?? source}>
          {index > 0 && " › "}
          <button
            onClick={() => onGo({ kind: "contents", source, node })}
            className="text-left hover:underline"
          >
            {heading}
          </button>
        </span>
      ))}
    </nav>
  );
}

const Release = (props: { title: string; published: string | null }) => (
  <div className="mt-1 text-[12.5px]" style={MUTED}>
    {props.title}
    {props.published ? `, published ${props.published}` : ""}
  </div>
);

function Contents(props: {
  contents: LawToc;
  verifiedSections: Readonly<Record<string, SectionCoverageSummary>>;
  onGo: Go;
}) {
  const { contents, verifiedSections, onGo } = props;
  const { source, node, ancestors, children, release } = contents;
  const sectionName = (number: string) => (source === "california" ? `CA ${number}` : number);
  return (
    <>
      {node && <Crumbs source={source} levels={ancestors} onGo={onGo} />}
      <h1 className="mt-2 text-[21px] leading-snug font-semibold">
        {node?.heading ?? SOURCE_TITLE[source]}
      </h1>
      <Release {...release} />
      <div className="mt-5 overflow-hidden rounded-xl border">
        {children.map((child, index) => {
          const verified =
            child.kind === "section" ? verifiedSections[child.number.toUpperCase()] : undefined;
          return (
            <button
              key={index}
              onClick={() =>
                onGo(
                  child.kind === "group"
                    ? { kind: "contents", source, node: child.node }
                    : { kind: "section", citation: sectionName(child.number) },
                )
              }
              className="flex w-full items-baseline justify-between gap-3 border-b px-4 py-2.5 text-left text-[14px] last:border-b-0 hover:bg-[var(--bg-hover)]"
            >
              <span className="min-w-0">
                {child.kind === "section" && (
                  <span className="font-semibold">§ {child.number} </span>
                )}
                {child.heading}
              </span>
              {verified && (
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{ background: "rgba(16, 185, 129, 0.16)", color: "#059669" }}
                >
                  Verified · {verified.citedBlocks}/{verified.totalBlocks}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

const indent = (depth: number) => ({ paddingLeft: `${depth * INDENT_REM}rem` });

function Part(props: { part: LawPart; numbers: readonly NumberQuoteRef[] }) {
  const { part, numbers } = props;
  if (part.kind === "table")
    return (
      <div className="overflow-x-auto" style={indent(part.depth)}>
        <table className="text-[13.5px]">
          <tbody>
            {part.rows.map((cells, row) => (
              <tr key={row}>
                {cells.map((cell, column) => (
                  <td key={column} className="border px-2.5 py-1 align-top">
                    <HighlightedText text={cell} numbers={numbers} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  const { text, depth, markerEnd } = part.line;
  return (
    <p style={indent(depth)}>
      {markerEnd > 0 && <span className="font-semibold">{text.slice(0, markerEnd)}</span>}
      <HighlightedText text={text.slice(markerEnd)} numbers={numbers} />
    </p>
  );
}

function matchesFilter(coverage: BlockCoverageEntry | null, filter: CoverageBlockFilter): boolean {
  if (filter === "all") return true;
  if (!coverage) return false;
  if (filter === "cited") return coverage.status === "cited";
  if (filter === "conflicts") return coverage.conflicts.length > 0;
  return coverage.status === "out_of_scope";
}

function SectionBlock(props: {
  block: LawSection["blocks"][number];
  showOverlay: boolean;
  expanded: boolean;
  onToggle: () => void;
  onJumpBlock: (blockId: string) => void;
  setRef: (node: HTMLDivElement | null) => void;
}) {
  const { block, showOverlay, expanded, onToggle, onJumpBlock, setRef } = props;
  const { citation, versionHeading, cited, parts, coverage } = block;
  const activeNumbers = showOverlay && coverage ? coverage.numbers : [];
  return (
    <div>
      {versionHeading && <h2 className="mt-6 text-[16px] font-semibold">{versionHeading}</h2>}
      <div
        ref={setRef}
        title={citation}
        aria-current={cited ? "location" : undefined}
        className="space-y-2 rounded-lg px-3 py-1.5"
        style={blockOverlayStyle(coverage, cited, showOverlay)}
      >
        {showOverlay && coverage && (
          <BlockCoverageBadges coverage={coverage} expanded={expanded} onToggle={onToggle} />
        )}
        {parts.map((part, index) => (
          <Part key={index} part={part} numbers={activeNumbers} />
        ))}
        {showOverlay && coverage && coverage.outOfScope.length > 0 && !expanded && (
          <div className="text-[12px]" style={MUTED}>
            Out of scope: {coverage.outOfScope.map((item) => item.reason).join(" ")}
          </div>
        )}
        {expanded && coverage && (
          <BlockCoverageDrawer coverage={coverage} onJumpBlock={onJumpBlock} />
        )}
      </div>
    </div>
  );
}

function Section(props: { section: LawSection; onGo: Go }) {
  const { section, onGo } = props;
  const target = useRef<HTMLDivElement | null>(null);
  const blockNodes = useRef(new Map<string, HTMLDivElement>());
  const [showOverlay, setShowOverlay] = useState(true);
  const [filter, setFilter] = useState<CoverageBlockFilter>("all");
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    setFilter("all");
    setExpandedIds(new Set());
  }, [section.citation]);

  useEffect(() => target.current?.scrollIntoView({ block: "center" }), [section]);

  const visibleBlocks =
    showOverlay && section.coverage
      ? section.blocks.filter((block) => matchesFilter(block.coverage, filter))
      : section.blocks;
  const expandableIds = visibleBlocks
    .filter((block) => block.coverage !== null)
    .map((block) => block.blockId);
  const allExpanded = expandableIds.length > 0 && expandableIds.every((id) => expandedIds.has(id));

  function toggleBlock(blockId: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(blockId)) next.delete(blockId);
      else next.add(blockId);
      return next;
    });
  }

  function jumpToBlock(blockId: string) {
    setFilter("all");
    setExpandedIds((prev) => new Set([...prev, blockId]));
    requestAnimationFrame(() =>
      blockNodes.current.get(blockId)?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  return (
    <>
      <Crumbs source={section.source} levels={section.levels} onGo={onGo} />
      <h1 className="mt-2 text-[21px] leading-snug font-semibold">{section.citation}</h1>
      <div className="mt-0.5 text-[16px]" style={{ color: "var(--text-secondary)" }}>
        {section.heading}
      </div>
      <Release {...section.release} />
      {section.source === "california" && (
        <div className="mt-1 text-[12.5px]" style={MUTED}>
          {CONFORMITY_NOTE}
        </div>
      )}
      {section.coverage && (
        <SectionCoverageBar
          summary={section.coverage}
          showOverlay={showOverlay}
          filter={filter}
          allExpanded={allExpanded}
          onToggle={() => setShowOverlay((prev) => !prev)}
          onFilter={setFilter}
          onToggleExpandAll={() => setExpandedIds(allExpanded ? new Set() : new Set(expandableIds))}
        />
      )}
      <article className="mt-5 space-y-1.5 text-[15px] leading-[1.7]">
        {visibleBlocks.map((block) => (
          <SectionBlock
            key={block.blockId}
            block={block}
            showOverlay={showOverlay}
            expanded={showOverlay && expandedIds.has(block.blockId)}
            onToggle={() => toggleBlock(block.blockId)}
            onJumpBlock={jumpToBlock}
            setRef={(node) => {
              if (node) blockNodes.current.set(block.blockId, node);
              else blockNodes.current.delete(block.blockId);
              if (block.cited) target.current = node;
            }}
          />
        ))}
      </article>
    </>
  );
}

export function LawReader(props: { law: LawReaderState; onGo: Go; onBack: () => void }) {
  const { onGo, onBack } = props;
  const { backLabel, contents, section, verifiedSections, problem } = props.law;
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b px-8 py-2.5">
        <button
          onClick={onBack}
          className="mx-auto block w-full max-w-[760px] text-left text-[13.5px] hover:underline"
          style={{ color: "var(--text-secondary)" }}
        >
          ← {backLabel}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-8 py-5">
        <div className="mx-auto max-w-[760px]">
          {problem && (
            <div className="text-[14px]" style={{ color: "var(--danger-fg)" }}>
              {problem}
            </div>
          )}
          {contents && (
            <Contents contents={contents} verifiedSections={verifiedSections} onGo={onGo} />
          )}
          {section && <Section section={section} onGo={onGo} />}
        </div>
      </div>
    </div>
  );
}
