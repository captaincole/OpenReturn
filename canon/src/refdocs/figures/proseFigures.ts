import { getDocumentProxy } from "unpdf";
import { PAGE_SEPARATOR, type PageSlice } from "../extract";
import type { PositionedText } from "../face/pageLines";
import { FIGURE_HEADING_PREFIX, FIGURE_SLUG_PREFIX, MAX_HEADING_CHARS } from "../face/parseFace";
import type { ParsedDoc } from "../parse";
import type { Figure } from "./figureFile";
import { placeFigures, type PlacedFigure } from "./placeFigures";

/*
 * A chart on a page of instructions or of a publication. The prose parser
 * reads a page's text as the PDF library joins it: each text item, plus a
 * newline where the item ends a line. The chart's items are taken out of that
 * text before the parser runs, so the chart's words do not mix into the
 * paragraphs around it. The chart then comes back as one block of its own.
 */

export interface PageFigure {
  pageNum: number;
  figure: PlacedFigure;
}

interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
  width?: number;
}

interface PageItem {
  /** The item's text as the page text has it: its string, plus a newline at a line end. */
  printed: string;
  /** Null for a rotated item (a margin note): it has no place in a chart. */
  positioned: PositionedText | null;
}

function pageItems(items: PdfTextItem[]): PageItem[] {
  return items
    .filter((item) => item.str != null)
    .map((item) => {
      const [, skew = 0, , , left = 0, baseline = 0] = item.transform ?? [];
      const upright = Math.abs(skew) < 0.01;
      return {
        printed: item.str! + (item.hasEOL ? "\n" : ""),
        positioned: upright
          ? { str: item.str!, x: left, y: baseline, width: item.width ?? 0 }
          : null,
      };
    });
}

/* The page's text without the chart's items. A line the chart ended still ends. */
function textWithout(items: readonly PageItem[], kept: ReadonlySet<PositionedText>): string {
  let text = "";
  for (const item of items) {
    const stays = item.positioned === null || kept.has(item.positioned);
    if (stays) text += item.printed;
    else if (item.printed.endsWith("\n") && text.length > 0 && !text.endsWith("\n")) text += "\n";
  }
  return text;
}

/* Lays the pages out again as the document's text, each with its new length. */
function joinPages(pageTexts: readonly string[]): { canonicalText: string; pages: PageSlice[] } {
  const pages: PageSlice[] = [];
  let canonicalText = "";
  pageTexts.forEach((pageText, i) => {
    if (i > 0) canonicalText += PAGE_SEPARATOR;
    const charStart = canonicalText.length;
    canonicalText += pageText;
    pages.push({ pageNum: i + 1, charStart, charEnd: canonicalText.length });
  });
  return { canonicalText, pages };
}

/*
 * Takes each chart of `figures` out of its page's text. `pageTexts` is
 * extractPdf's text for each page. Fails when a page's text is not the join
 * of its items: the chart's words could then not be taken out exactly.
 */
export async function takeProseFigures(
  bytes: Uint8Array,
  pageTexts: readonly string[],
  figures: readonly Figure[],
): Promise<{ canonicalText: string; pages: PageSlice[]; placed: PageFigure[] }> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const texts = [...pageTexts];
  const placed: PageFigure[] = [];
  const pageNums = [...new Set(figures.map((figure) => figure.page))].sort(
    (first, second) => first - second,
  );
  for (const pageNum of pageNums) {
    const onPage = figures.filter((figure) => figure.page === pageNum);
    if (pageNum > pageTexts.length) {
      throw new Error(`figure ${onPage[0].id}: the document has no page ${pageNum}`);
    }
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const items = pageItems(content.items as PdfTextItem[]);
    if (items.map((item) => item.printed).join("") !== pageTexts[pageNum - 1]) {
      throw new Error(`figure ${onPage[0].id}: the text of page ${pageNum} is not its text items`);
    }
    const positioned = items.flatMap((item) => (item.positioned ? [item.positioned] : []));
    const result = placeFigures(positioned, onPage);
    texts[pageNum - 1] = textWithout(items, new Set(result.rest));
    placed.push(...result.placed.map((figure) => ({ pageNum, figure })));
  }
  return { ...joinPages(texts), placed };
}

type Section = ParsedDoc["sections"][number];
type Block = ParsedDoc["blocks"][number];

function uniqueSlug(slug: string, used: Set<string>): string {
  let unique = slug;
  for (let suffix = 2; used.has(unique); suffix++) unique = `${slug}-${suffix}`;
  used.add(unique);
  return unique;
}

/*
 * Adds each chart after the document's own sections, as one section with one
 * block, so no section of the document is renumbered. The chart's text goes
 * at the end of the document's text.
 */
export function appendFigures(
  doc: ParsedDoc & { canonicalText: string },
  docId: string,
  figures: readonly PageFigure[],
): ParsedDoc & { canonicalText: string } {
  const used = new Set(doc.sections.map((section) => section.headingSlug));
  const sections: Section[] = [...doc.sections];
  const blocks: Block[] = [...doc.blocks];
  let canonicalText = doc.canonicalText;
  for (const { pageNum, figure } of figures) {
    canonicalText += "\n\n";
    const charStart = canonicalText.length;
    canonicalText += figure.rows.join("\n");
    const charEnd = canonicalText.length;
    const slug = uniqueSlug(`${FIGURE_SLUG_PREFIX}${figure.id}`, used);
    const sectionId = `${docId}::sec::${slug}`;
    sections.push({
      sectionId,
      heading: `${FIGURE_HEADING_PREFIX}${figure.title}`.slice(0, MAX_HEADING_CHARS),
      headingSlug: slug,
      parentSectionId: null,
      ordinal: sections.length,
      firstPage: pageNum,
      charStart,
      charEnd,
    });
    blocks.push({
      blockId: `${sectionId}::b01`,
      sectionId,
      pageNum,
      blockType: "figure",
      ordinal: blocks.length,
      text: canonicalText.slice(charStart, charEnd),
      charStart,
      charEnd,
    });
  }
  return { canonicalText, sections, blocks };
}
