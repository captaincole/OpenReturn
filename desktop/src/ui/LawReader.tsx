/*
 * The law, one page at a time: a level of the table of contents, or a whole section with
 * each line indented by its level. A cited subdivision is marked and scrolled to.
 */
import { useEffect, useRef, useState } from "react";
import {
  openLawContents,
  openLawSection,
  type LawPlace,
  type LawSectionView,
  type LawSource,
  type LawToc,
} from "../canonHost/lawReader";
import { lawLines, lawParts, type LawPart } from "../core/lawLines";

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

type Page = { kind: "contents"; data: LawToc } | { kind: "section"; data: LawSectionView };
type Go = (place: LawPlace) => void;

async function load(place: LawPlace): Promise<Page> {
  return place.kind === "contents"
    ? { kind: "contents", data: await openLawContents(place.source, place.node) }
    : { kind: "section", data: await openLawSection(place.citation) };
}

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

function Contents(props: { contents: LawToc; onGo: Go }) {
  const { contents, onGo } = props;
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
        {children.map((child, index) => (
          <button
            key={index}
            onClick={() =>
              onGo(
                child.kind === "group"
                  ? { kind: "contents", source, node: child.node }
                  : { kind: "section", citation: sectionName(child.number) },
              )
            }
            className="block w-full border-b px-4 py-2.5 text-left text-[14px] last:border-b-0 hover:bg-[var(--bg-hover)]"
          >
            {child.kind === "section" && <span className="font-semibold">§ {child.number} </span>}
            {child.heading}
          </button>
        ))}
      </div>
    </>
  );
}

const indent = (depth: number) => ({ paddingLeft: `${depth * INDENT_REM}rem` });

function Part(props: { part: LawPart }) {
  const { part } = props;
  if (part.kind === "table")
    return (
      <div className="overflow-x-auto" style={indent(part.depth)}>
        <table className="text-[13.5px]">
          <tbody>
            {part.rows.map((cells, row) => (
              <tr key={row}>
                {cells.map((cell, column) => (
                  <td key={column} className="border px-2.5 py-1 align-top">
                    {cell}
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
      {text.slice(markerEnd)}
    </p>
  );
}

function Section(props: { view: LawSectionView; onGo: Go }) {
  const { view, onGo } = props;
  const target = useRef<HTMLDivElement>(null);
  const versionAt = new Map(view.versions.map((version) => [version.firstBlockId, version]));

  useEffect(() => target.current?.scrollIntoView({ block: "center" }), [view]);

  return (
    <>
      <Crumbs source={view.source} levels={view.section.breadcrumbs} onGo={onGo} />
      <h1 className="mt-2 text-[21px] leading-snug font-semibold">{view.section.citation}</h1>
      <div className="mt-0.5 text-[16px]" style={{ color: "var(--text-secondary)" }}>
        {view.section.heading}
      </div>
      <Release {...view.release} />
      {view.source === "california" && (
        <div className="mt-1 text-[12.5px]" style={MUTED}>
          {CONFORMITY_NOTE}
        </div>
      )}
      <article className="mt-5 text-[15px] leading-[1.7]">
        {view.blocks.map((block) => {
          const version = versionAt.get(block.blockId);
          const cited = block.blockId === view.targetBlockId;
          return (
            <div key={block.blockId}>
              {version && <h2 className="mt-6 text-[16px] font-semibold">{version.heading}</h2>}
              <div
                ref={cited ? target : undefined}
                title={block.citation}
                aria-current={cited ? "location" : undefined}
                className="space-y-2 rounded-lg px-3 py-1.5"
                style={cited ? { background: "var(--bg-active)" } : undefined}
              >
                {lawParts(lawLines(block.path, block.text)).map((part, index) => (
                  <Part key={index} part={part} />
                ))}
              </div>
            </div>
          );
        })}
      </article>
    </>
  );
}

export function LawReader(props: {
  place: LawPlace;
  backLabel: string;
  onGo: Go;
  onBack: () => void;
}) {
  const { place, backLabel, onGo, onBack } = props;
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPage(null);
    setError(null);
    load(place)
      .then((loaded) => active && setPage(loaded))
      .catch((err) => active && setError(err instanceof Error ? err.message : String(err)));
    return () => {
      active = false;
    };
  }, [place]);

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
          {error && (
            <div className="text-[14px]" style={{ color: "var(--danger-fg)" }}>
              {error}
            </div>
          )}
          {page?.kind === "contents" && <Contents contents={page.data} onGo={onGo} />}
          {page?.kind === "section" && <Section view={page.data} onGo={onGo} />}
        </div>
      </div>
    </div>
  );
}
