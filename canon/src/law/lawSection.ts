import { getDocument } from "../db/corpusStore";
import { versionOfSectionId } from "./caCitation";
import { citationIn, type LawSource, parseLawTarget, sourceOfTarget } from "./citation";
import { lawLibraryOfSource } from "./lawLibrary";
import {
  catchlineOf,
  lawDocIdOf,
  sectionBlocks,
  type StoredSection,
  targetSectionId,
  versionSectionIds,
} from "./lawRead";
import { ancestorsOf, type LawTocEntry } from "./lawToc";

/*
 * One whole section, of the Code, the regulations or California's code,
 * for the app's law page, and the library's status. A California
 * number with several versions shows them all, in order, each under its
 * own heading. lawDocIdOf() returns null for a source whose law file is not
 * installed, so a missing file is never opened.
 */

export interface LawSectionBlock {
  blockId: string;
  /** The citation path: ["g", "1"]. A continuation or a second piece shares its unit's path. */
  path: string[];
  citation: string;
  text: string;
}

export interface LawSectionPage {
  source: LawSource;
  section: {
    /** As printed: "469", "1400Z–2", "1.469-5T". */
    number: string;
    citation: string;
    heading: string;
    /** The structure levels above the section, outermost first: "Subtitle A—Income Taxes", … */
    breadcrumbs: LawTocEntry[];
  };
  release: { title: string; published: string | null };
  blocks: LawSectionBlock[];
  /** A number with several versions: each one's heading and first block. Empty for one version. */
  versions: LawSectionVersion[];
}

export interface LawSectionVersion {
  version: number;
  /** "Version 2 of 2. (Amended by Stats. 2026, … Operative January 1, 2027, …)". */
  heading: string;
  firstBlockId: string;
}

/** null when the input is not a bare section number, or the library has no such section. */
export async function readLawSection(input: string): Promise<LawSectionPage | null> {
  const target = parseLawTarget(input);
  if (!target || target.kind === "block" || target.path.length > 0) return null;
  const source = sourceOfTarget(target);
  const sectionId = await targetSectionId(target);
  const docId = await lawDocIdOf(source);
  if (!sectionId || !docId) return null;
  const ids = await versionSectionIds(sectionId);
  const [doc, ...found] = await Promise.all([
    getDocument(docId, lawLibraryOfSource(source)),
    ...ids.map(sectionBlocks),
  ]);
  const sections = found.filter((section): section is StoredSection => section !== null);
  if (!doc || sections.length === 0) return null;
  const [first] = sections;
  return {
    source,
    section: {
      number: first.number,
      citation: citationIn(source, first.number, []),
      heading: catchlineOf(first.heading),
      breadcrumbs: await ancestorsOf(ids[0]),
    },
    release: { title: doc.title, published: doc.published },
    blocks: sections.flatMap((section) =>
      section.blocks.map(({ blockId, path, citation, text }) => ({
        blockId,
        path,
        citation,
        text,
      })),
    ),
    versions:
      sections.length > 1 ? sections.flatMap((section, i) => versionOf(section, ids[i])) : [],
  };
}

function versionOf(section: StoredSection, sectionId: string): LawSectionVersion[] {
  const first = section.blocks[0];
  if (!first) return [];
  return [
    {
      version: versionOfSectionId(sectionId),
      heading: catchlineOf(section.heading),
      firstBlockId: first.blockId,
    },
  ];
}
