import type { RefBlock, RefSection } from "../../db/corpusStore";
import { MAX_BLOCK_CHARS, splitRange } from "../chunk";
import { PAGE_SEPARATOR, type PageSlice } from "../extract";
import type { PlacedFigure } from "../figures/placeFigures";
import { faceRows } from "./faceRows";

/*
 * The form face is cited by part, not by line: a section is a part as
 * printed ("Part I Gross Profit and Contract Price"), and the rows before
 * Part I are the header. A form with no parts gets one section per page.
 * A part longer than the block cap splits between rows, never inside one.
 */

/** Every face section heading starts with this, so a citation says "printed on the form". */
export const FACE_HEADING_PREFIX = "Form face: ";
/** Face section slugs start with this, so they never take an instruction section's slug. */
export const FACE_SLUG_PREFIX = "face-";

// "Part II Installment Sale Income. Complete…", "Part III—Related…"; not "Part I, line 27".
const PART_ROW_RE = /^Part ([IVXL]+)(?=$|[\s—–]+[A-Z(])/;
const SENTENCE_END_RE = /\.\s/;
export const MAX_HEADING_CHARS = 100;

/** A chart's section heading starts with this. */
export const FIGURE_HEADING_PREFIX = "Figure: ";
/** A chart's section slug starts with this. */
export const FIGURE_SLUG_PREFIX = "figure-";

export interface FaceInputPage {
  pageNum: number;
  lines: string[];
  figures?: readonly PlacedFigure[];
}

type Section = Omit<RefSection, "docId">;
type Block = Omit<RefBlock, "docId">;

export interface ParsedFace {
  text: string;
  pages: PageSlice[];
  sections: Section[];
  blocks: Block[];
}

interface SectionName {
  slug: string;
  heading: string;
}

interface PlacedRow {
  text: string;
  pageNum: number;
  start: number;
  end: number;
  /** Set on the row that opens a section. */
  opens?: SectionName;
  /** Set on a row of this chart: its rows are the blocks of the chart's section. */
  figure?: PlacedFigure;
}

function partName(row: string): SectionName | null {
  const part = row.match(PART_ROW_RE);
  if (!part) return null;
  const sentenceEnd = row.search(SENTENCE_END_RE);
  const title = sentenceEnd > 0 ? row.slice(0, sentenceEnd) : row;
  return { slug: `part-${part[1].toLowerCase()}`, heading: title.slice(0, MAX_HEADING_CHARS) };
}

/* Lays the rows out as the face text: one row per line, each page's charts after its rows, pages apart. */
function placeRows(pages: readonly FaceInputPage[]): {
  text: string;
  rows: PlacedRow[];
  slices: PageSlice[];
} {
  const rows: PlacedRow[] = [];
  const slices: PageSlice[] = [];
  let text = "";
  for (const page of pages) {
    if (slices.length > 0) text += PAGE_SEPARATOR;
    const charStart = text.length;
    const printed = faceRows(page.lines).map((row) => ({ row, figure: undefined }));
    const charts = (page.figures ?? []).flatMap((figure) =>
      figure.rows.map((row) => ({ row, figure })),
    );
    [...printed, ...charts].forEach(({ row, figure }, i) => {
      if (i > 0) text += "\n";
      rows.push({
        text: row,
        pageNum: page.pageNum,
        start: text.length,
        end: text.length + row.length,
        figure,
      });
      text += row;
    });
    slices.push({ pageNum: page.pageNum, charStart, charEnd: text.length });
  }
  return { text, rows, slices };
}

/* `rows` are the printed rows; a chart's rows take no part in the form's sections. */
function markSections(rows: PlacedRow[]): void {
  const hasParts = rows.some((row) => partName(row.text) !== null);
  rows.forEach((row, i) => {
    const newPage = i === 0 || rows[i - 1].pageNum !== row.pageNum;
    if (!hasParts) {
      if (newPage) row.opens = { slug: `page-${row.pageNum}`, heading: `page ${row.pageNum}` };
      return;
    }
    const part = partName(row.text);
    if (part) row.opens = part;
    else if (i === 0) row.opens = { slug: "header", heading: "header" };
  });
}

/*
 * Rows that share a section and a page, in pieces under the block cap. A
 * chart is one piece whatever its size: half a chart's boxes mean nothing.
 */
function rowPieces(rows: readonly PlacedRow[]): PlacedRow[][] {
  const pieces: PlacedRow[][] = [];
  for (const row of rows) {
    const piece = pieces.at(-1);
    const sameChart = row.figure !== undefined && row.figure === piece?.[0].figure;
    const joins =
      piece !== undefined &&
      row.figure === piece[0].figure &&
      row.opens === undefined &&
      row.pageNum === piece[0].pageNum &&
      (sameChart || row.end - piece[0].start <= MAX_BLOCK_CHARS);
    if (joins) piece.push(row);
    else pieces.push([row]);
  }
  return pieces;
}

function uniqueSlug(slug: string, used: Set<string>): string {
  let unique = slug;
  for (let suffix = 2; used.has(unique); suffix++) unique = `${slug}-${suffix}`;
  used.add(unique);
  return unique;
}

function openSection(
  docId: string,
  row: PlacedRow,
  name: SectionName,
  used: Set<string>,
  ordinal: number,
): Section {
  const slug = uniqueSlug(`${FACE_SLUG_PREFIX}${name.slug}`, used);
  return {
    sectionId: `${docId}::sec::${slug}`,
    heading: `${FACE_HEADING_PREFIX}${name.heading}`,
    headingSlug: slug,
    parentSectionId: null,
    ordinal,
    firstPage: row.pageNum,
    charStart: row.start,
    charEnd: row.start,
  };
}

/* A chart's section: its title is the heading, and the chart is its one block. */
function openFigureSection(
  docId: string,
  row: PlacedRow,
  figure: PlacedFigure,
  used: Set<string>,
): Section {
  const slug = uniqueSlug(`${FIGURE_SLUG_PREFIX}${figure.id}`, used);
  return {
    sectionId: `${docId}::sec::${slug}`,
    heading: `${FIGURE_HEADING_PREFIX}${figure.title}`.slice(0, MAX_HEADING_CHARS),
    headingSlug: slug,
    parentSectionId: null,
    ordinal: 0,
    firstPage: row.pageNum,
    charStart: row.start,
    charEnd: row.end,
  };
}

interface OpenSection {
  section: Section;
  blockCount: number;
}

/*
 * The blocks of one piece of rows, numbered on from the section's last block.
 * A chart's piece is one block; any other piece splits at the block cap.
 */
function pieceBlocks(
  text: string,
  piece: readonly PlacedRow[],
  open: OpenSection,
  blockType: Block["blockType"],
): Block[] {
  const first = piece[0];
  const end = piece[piece.length - 1].end;
  const ranges: [number, number][] =
    blockType === "figure" ? [[first.start, end]] : splitRange(text, first.start, end);
  return ranges.map(([from, to]) => {
    open.blockCount += 1;
    return {
      blockId: `${open.section.sectionId}::b${String(open.blockCount).padStart(2, "0")}`,
      sectionId: open.section.sectionId,
      pageNum: first.pageNum,
      blockType,
      ordinal: 0,
      text: text.slice(from, to),
      charStart: from,
      charEnd: to,
    };
  });
}

/*
 * `usedSlugs` holds the instruction sections' slugs of the same document;
 * a face slug that meets one takes a numeric suffix. The charts' sections
 * come after the form's own, so a chart never renumbers a part of the form.
 */
export function parseFace(
  pages: readonly FaceInputPage[],
  docId: string,
  usedSlugs: Set<string> = new Set(),
): ParsedFace {
  const { text, rows, slices } = placeRows(pages);
  markSections(rows.filter((row) => row.figure === undefined));
  const printed: OpenSection[] = [];
  const charts = new Map<PlacedFigure, OpenSection>();
  const blocks: Block[] = [];
  for (const piece of rowPieces(rows)) {
    const first = piece[0];
    if (first.figure) {
      const chart = charts.get(first.figure) ?? {
        section: openFigureSection(docId, first, first.figure, usedSlugs),
        blockCount: 0,
      };
      charts.set(first.figure, chart);
      chart.section.charEnd = piece[piece.length - 1].end;
      blocks.push(...pieceBlocks(text, piece, chart, "figure"));
      continue;
    }
    if (first.opens) {
      const last = printed.at(-1);
      if (last) last.section.charEnd = first.start;
      const section = openSection(docId, first, first.opens, usedSlugs, printed.length);
      printed.push({ section, blockCount: 0 });
    }
    blocks.push(...pieceBlocks(text, piece, printed[printed.length - 1], "form_face"));
  }
  const last = printed.at(-1);
  if (last) last.section.charEnd = text.length;
  const sections = [...printed, ...charts.values()].map((open, ordinal) => ({
    ...open.section,
    ordinal,
  }));
  return {
    text,
    pages: slices,
    sections,
    blocks: blocks.map((block, ordinal) => ({ ...block, ordinal })),
  };
}
