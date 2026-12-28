/* The open page of the law: a level of its contents, or a section with each line laid out. */
import type { LawSectionView, LawSource, LawToc } from "../canonHost/lawReader";
import { lawLines, lawParts, type LawPart } from "../core/lawLines";
import type { AppModel } from "../core/state/appModel";
import type { LawPage } from "../core/state/library";
import { NOT_LOADED, type Loaded } from "../core/state/loaded";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import type { Navigation } from "./navigation";

export interface LawBlock {
  blockId: string;
  citation: string;
  /** The heading of the version that begins here, when a section has more than one. */
  versionHeading: string | null;
  /** The cited subdivision. */
  cited: boolean;
  parts: LawPart[];
}

export interface LawSection {
  source: LawSource;
  citation: string;
  heading: string;
  levels: LawSectionView["section"]["breadcrumbs"];
  release: LawSectionView["release"];
  blocks: LawBlock[];
}

export interface LawReaderState {
  backLabel: string;
  contents: LawToc | null;
  section: LawSection | null;
  problem: string | null;
}

function sectionOf(view: LawSectionView): LawSection {
  const headings = new Map(view.versions.map((one) => [one.firstBlockId, one.heading]));
  return {
    source: view.source,
    citation: view.section.citation,
    heading: view.section.heading,
    levels: view.section.breadcrumbs,
    release: view.release,
    blocks: view.blocks.map(({ blockId, citation, path, text }) => ({
      blockId,
      citation,
      versionHeading: headings.get(blockId) ?? null,
      cited: blockId === view.targetBlockId,
      parts: lawParts(lawLines(path, text)),
    })),
  };
}

const NO_PAGE: Readable<Loaded<LawPage>> = new StateCell<Loaded<LawPage>>(NOT_LOADED);

/** Null while no page of the law is open. */
export function lawPageState(
  { library }: AppModel,
  nav: Navigation,
): Readable<LawReaderState | null> {
  const page = following(nav.law, ({ place }) => (place ? library.lawPage(place) : NO_PAGE));
  const read = derived([page], ({ value, problem }) => ({
    contents: value?.kind === "contents" ? value.contents : null,
    section: value?.kind === "section" ? sectionOf(value.section) : null,
    problem,
  }));
  return derived(
    [nav.law, read],
    ({ place, backLabel }, shown) => place && { backLabel, ...shown },
  );
}
