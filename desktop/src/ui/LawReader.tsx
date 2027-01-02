/*
 * The law, one page at a time: a level of the table of contents, or a whole section with
 * each line indented by its level. For formally verified sections, renders the calm
 * flippable reading margins (Statute <-> Dafny) alongside the primary text.
 */
import { useEffect, useRef, useState } from "react";
import type { LawPlace, LawSource, LawToc } from "../canonHost/lawReader";
import type { LawPart } from "../core/lawLines";
import type { NumberQuoteRef, SectionCoverageSummary } from "../core/statuteCoverage";
import type { LawBlock, LawReaderState, LawSection } from "../viewModels/lawPage";
import {
  HighlightedText,
  SectionCoverageBar,
  type CoverageBlockFilter,
  type PrimaryMode,
} from "./library/LawCoverage";
import { defaultPinnedId, LawVerifiedSurface } from "./library/LawVerifiedSection";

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
    <nav aria-label="Contents" className="text-[12px]" style={MUTED}>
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
  <div className="mt-1 text-[12px]" style={MUTED}>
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
        <table className="text-[13px]">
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
      {markerEnd > 0 && <span className="font-medium">{text.slice(0, markerEnd)}</span>}
      <HighlightedText text={text.slice(markerEnd)} numbers={numbers} />
    </p>
  );
}

const renderBlockParts = (block: LawBlock, numbers: readonly NumberQuoteRef[]) =>
  block.parts.map((part, index) => <Part key={index} part={part} numbers={numbers} />);

function Section(props: { section: LawSection; onGo: Go }) {
  const { section, onGo } = props;
  const target = useRef<HTMLDivElement | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [primaryMode, setPrimaryMode] = useState<PrimaryMode>("statute");
  const [filter, setFilter] = useState<CoverageBlockFilter>("all");
  const [pinnedId, setPinnedId] = useState<string | null>(() =>
    defaultPinnedId(section, "statute"),
  );

  useEffect(() => target.current?.scrollIntoView({ block: "center" }), [section]);

  const handleFlip = () => {
    const next: PrimaryMode = primaryMode === "statute" ? "dafny" : "statute";
    setPrimaryMode(next);
    setPinnedId(defaultPinnedId(section, next));
  };

  return (
    <>
      <Crumbs source={section.source} levels={section.levels} onGo={onGo} />
      <h1 className="mt-2 text-[21px] leading-snug font-semibold">{section.citation}</h1>
      <div className="mt-0.5 text-[16px]" style={{ color: "var(--text-secondary)" }}>
        {section.heading}
      </div>
      <Release {...section.release} />
      {section.source === "california" && (
        <div className="mt-1 text-[12px]" style={MUTED}>
          {CONFORMITY_NOTE}
        </div>
      )}
      {section.coverage && (
        <SectionCoverageBar
          summary={section.coverage}
          outOfScopeCounts={section.dafnyDoc.outOfScopeCounts}
          showOverlay={showOverlay}
          primaryMode={primaryMode}
          filter={filter}
          onToggleOverlay={() => setShowOverlay((prev) => !prev)}
          onFlipPrimary={handleFlip}
          onFilter={setFilter}
        />
      )}
      {section.coverage && showOverlay ? (
        <LawVerifiedSurface
          key={primaryMode}
          section={section}
          primaryMode={primaryMode}
          filter={filter}
          pinnedId={pinnedId}
          onPin={setPinnedId}
          onFilter={setFilter}
          onOpenLaw={onGo}
          onTargetRef={(node) => {
            target.current = node;
          }}
          renderParts={renderBlockParts}
        />
      ) : (
        <article className="mt-5 space-y-1.5 text-[14px] leading-[1.72]">
          {section.blocks.map((block) => (
            <div key={block.blockId}>
              {block.versionHeading && (
                <h2 className="mt-6 text-[16px] font-semibold">{block.versionHeading}</h2>
              )}
              <div
                ref={block.cited ? target : undefined}
                title={block.citation}
                aria-current={block.cited ? "location" : undefined}
                className="space-y-1.5 rounded-lg px-3 py-1.5"
                style={block.cited ? { background: "var(--bg-active)" } : undefined}
              >
                {renderBlockParts(block, [])}
              </div>
            </div>
          ))}
        </article>
      )}
    </>
  );
}

export function LawReader(props: { law: LawReaderState; onGo: Go; onBack: () => void }) {
  const { onGo, onBack } = props;
  const { backLabel, contents, section, verifiedSections, problem } = props.law;
  const wide = Boolean(section?.coverage);
  const widthClass = wide ? "max-w-[1180px]" : "max-w-[760px]";
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b px-8 py-2.5">
        <button
          onClick={onBack}
          className={`mx-auto block w-full ${widthClass} text-left text-[13.5px] hover:underline`}
          style={{ color: "var(--text-secondary)" }}
        >
          ← {backLabel}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-8 py-5">
        <div className={`mx-auto ${widthClass}`}>
          {problem && (
            <div className="text-[14px]" style={{ color: "var(--danger-fg)" }}>
              {problem}
            </div>
          )}
          {contents && (
            <Contents contents={contents} verifiedSections={verifiedSections} onGo={onGo} />
          )}
          {section && <Section key={section.citation} section={section} onGo={onGo} />}
        </div>
      </div>
    </div>
  );
}
