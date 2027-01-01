/* The open page of the law: a level of its contents, or a section with each line laid out. */
import type { LawSectionView, LawSource, LawToc } from "../canonHost/lawReader";
import { buildDafnyDocument, type SectionDafnyDocument } from "../core/dafnyDocument";
import { lawLines, lawParts, type LawPart } from "../core/lawLines";
import type { AppModel } from "../core/state/appModel";
import type { LawPage } from "../core/state/library";
import { NOT_LOADED, type Loaded } from "../core/state/loaded";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import {
  highlightQuotedNumbers,
  sectionIdOfBlock,
  verifiedSectionsByNumber,
  type BlockCoverageEntry,
  type SectionCoverageSummary,
  type StatuteCoverageData,
} from "../core/statuteCoverage";
import type { Navigation } from "./navigation";

export { highlightQuotedNumbers };

export interface LawBlock {
  blockId: string;
  citation: string;
  /** The heading of the version that begins here, when a section has more than one. */
  versionHeading: string | null;
  /** The cited subdivision. */
  cited: boolean;
  parts: LawPart[];
  /** Formal verification metadata for this subdivision, or null when uncovered/unloaded. */
  coverage: BlockCoverageEntry | null;
}

export interface LawSection {
  source: LawSource;
  citation: string;
  heading: string;
  levels: LawSectionView["section"]["breadcrumbs"];
  release: LawSectionView["release"];
  blocks: LawBlock[];
  /** Formal verification summary for this section, or null when no Dafny module covers it. */
  coverage: SectionCoverageSummary | null;
  /** Complexity-ordered continuous Dafny document and dependency index for reading margins. */
  dafnyDoc: SectionDafnyDocument;
}

export interface LawReaderState {
  backLabel: string;
  contents: LawToc | null;
  section: LawSection | null;
  /** Verified sections in the open table-of-contents book, keyed by uppercase section number. */
  verifiedSections: Readonly<Record<string, SectionCoverageSummary>>;
  problem: string | null;
}

function sectionOf(view: LawSectionView, coverageData: StatuteCoverageData | null): LawSection {
  const headings = new Map(view.versions.map((one) => [one.firstBlockId, one.heading]));
  const firstBlockId = view.blocks[0]?.blockId;
  const sectionId = firstBlockId ? sectionIdOfBlock(firstBlockId) : null;
  const sectionCoverage = sectionId ? (coverageData?.sections[sectionId] ?? null) : null;
  const blocks: LawBlock[] = view.blocks.map(({ blockId, citation, path, text }) => ({
    blockId,
    citation,
    versionHeading: headings.get(blockId) ?? null,
    cited: blockId === view.targetBlockId,
    parts: lawParts(lawLines(path, text)),
    coverage: coverageData?.blocks[blockId] ?? null,
  }));
  const sectionModules = sectionCoverage
    ? (coverageData?.modules.filter((mod) => sectionCoverage.modules.includes(mod.moduleName)) ??
      [])
    : [];
  return {
    source: view.source,
    citation: view.section.citation,
    heading: view.section.heading,
    levels: view.section.breadcrumbs,
    release: view.release,
    coverage: sectionCoverage,
    dafnyDoc: buildDafnyDocument(blocks, sectionModules),
    blocks,
  };
}

const NO_PAGE: Readable<Loaded<LawPage>> = new StateCell<Loaded<LawPage>>(NOT_LOADED);

/** Null while no page of the law is open. */
export function lawPageState(
  { library }: AppModel,
  nav: Navigation,
): Readable<LawReaderState | null> {
  const page = following(nav.law, ({ place }) => (place ? library.lawPage(place) : NO_PAGE));
  const coverage = library.statuteCoverage();
  const read = derived([page, coverage], ({ value, problem }, loadedCoverage) => ({
    contents: value?.kind === "contents" ? value.contents : null,
    section: value?.kind === "section" ? sectionOf(value.section, loadedCoverage.value) : null,
    verifiedSections:
      value?.kind === "contents"
        ? verifiedSectionsByNumber(loadedCoverage.value, value.contents.source)
        : {},
    problem,
  }));
  return derived(
    [nav.law, read],
    ({ place, backLabel }, shown) => place && { backLabel, ...shown },
  );
}
