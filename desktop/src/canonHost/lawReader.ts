/*
 * The law reader's data: one section, or one level of the table of contents, read by
 * Canon's own code from the law files. A citation in any form Canon reads opens its section:
 * "469(g)(1)", "26 CFR § 1.469-5T(a)", "CA 17041(a)", or the block id of a checked quote.
 */
import {
  parseLawTarget,
  resolvePath,
  type LawSource,
  type LawTarget,
} from "../../../canon/src/law/citation";
import { isLawBlockId } from "../../../canon/src/law/lawIds";
import { sectionBlocks, sourceOfFormat } from "../../../canon/src/law/lawRead";
import { readLawSection, type LawSectionPage } from "../../../canon/src/law/lawSection";
import { readLawToc, type LawToc } from "../../../canon/src/law/lawToc";

export { isLawBlockId };
export type { LawSource, LawToc };

/** What the law reader shows: a level of the contents, or a section at a citation. */
export type LawPlace =
  { kind: "contents"; source: LawSource; node?: string } | { kind: "section"; citation: string };

export interface LawSectionView extends LawSectionPage {
  /** The first block of the cited subdivision; null when the citation names the whole section. */
  targetBlockId: string | null;
}

/** The place that a typed citation names; null for any other words. */
export function lawPlaceOf(text: string): LawPlace | null {
  const target = parseLawTarget(text);
  if (!target || (target.kind === "block" && !isLawBlockId(target.blockId))) return null;
  return { kind: "section", citation: text.trim() };
}

/* A section number names its own library: a bare one is the Code, "CA 17041" is California's. */
const nameOf = (source: LawSource, number: string) =>
  source === "california" ? `CA ${number}` : number;

async function sectionNameOf(target: LawTarget): Promise<string | null> {
  if (target.kind === "block") {
    const section = await sectionBlocks(target.blockId.split("::").slice(0, 3).join("::"));
    return section ? nameOf(section.source, section.number) : null;
  }
  return nameOf(target.kind === "california" ? "california" : "statute", target.section);
}

/** The library a law document belongs to, from its format in the file. */
export const lawSourceOf = (document: { format: string }): LawSource =>
  sourceOfFormat(document.format);

export async function openLawSection(citation: string): Promise<LawSectionView> {
  const target = parseLawTarget(citation);
  const name = target ? await sectionNameOf(target) : null;
  const page = name ? await readLawSection(name) : null;
  if (!target || !page) throw new Error(`The law library has no section ${citation}.`);
  if (target.kind === "block") return { ...page, targetBlockId: target.blockId };
  const inside = target.path.length > 0 ? resolvePath(page.blocks, target.path) : [];
  return { ...page, targetBlockId: inside[0]?.blockId ?? null };
}

export async function openLawContents(source: LawSource, node?: string): Promise<LawToc> {
  const contents = await readLawToc(source, node);
  if (!contents) throw new Error("This part of the law is not installed, or it is switched off.");
  return contents;
}
