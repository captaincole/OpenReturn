/* Drawing helpers for the fake input documents, copied from marcus/generate-docs.ts. */

import { rgb, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";

export const PAGE_W = 612; // US Letter, points
export const PAGE_H = 792;

/* One value as it was drawn: the truth for a scan or a photo made from the page. */
export interface DrawnValue {
  /**
   * Path in the value object: "box1", "box12.0.amount". What the layout adds of its own starts
   * with "printed.": a total, a 0.00, the date of a statement.
   */
  field: string;
  text: string;
  /** From 1. */
  page: number;
  /** Points, from the top left of the page. Height is the capitals only. */
  box: [x: number, y: number, width: number, height: number];
}

export interface Ctx {
  page: PDFPage;
  reg: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
  /** When present, drawText() adds each text that names its field. */
  drawn?: DrawnValue[];
}

export const BLACK = rgb(0, 0, 0);
export const SHADE = rgb(0.93, 0.95, 0.97);

type TextOpts = { size?: number; bold?: boolean; italic?: boolean; field?: string };

/* ty() turns a y-down coordinate (top of the em-box) into pdf-lib's bottom-up baseline. */
export function ty(yTopDown: number, fontSize = 0): number {
  return PAGE_H - yTopDown - fontSize;
}

export function fmtMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  const fixed = abs.toFixed(2);
  const [whole, dec] = fixed.split(".");
  return sign + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + dec;
}

/* The width as drawn. pdf-lib's own width subtracts kerning, which it does not draw. */
export function widthOf(font: PDFFont, str: string, size: number): number {
  const inThousandths = [...str].reduce(
    (width, char) => width + font.widthOfTextAtSize(char, 1000),
    0,
  );
  return inThousandths * (size / 1000);
}

/* The width to align by, with pdf-lib's kerning: the PDFs in docs/ were made with it and stay as they are. */
export const alignedWidth = (font: PDFFont, str: string, size: number): number =>
  font.widthOfTextAtSize(str, size);

const fontOf = (ctx: Ctx, opts: TextOpts): PDFFont =>
  opts.italic ? ctx.italic : opts.bold ? ctx.bold : ctx.reg;

export function drawText(
  ctx: Ctx,
  str: string,
  xPos: number,
  yTopDown: number,
  opts: TextOpts & { color?: ReturnType<typeof rgb> } = {},
) {
  const { size = 9, color = BLACK, field } = opts;
  const font = fontOf(ctx, opts);
  ctx.page.drawText(str, { x: xPos, y: ty(yTopDown, size), size, font, color });
  if (field === undefined || str === "" || ctx.drawn === undefined) return;
  const capitals = size * 0.72;
  ctx.drawn.push({
    field,
    text: str,
    page: ctx.page.doc.getPages().indexOf(ctx.page) + 1,
    box: [xPos, yTopDown + size - capitals, widthOf(font, str, size), capitals],
  });
}

export function drawTextRight(
  ctx: Ctx,
  str: string,
  xRight: number,
  yTopDown: number,
  opts: TextOpts & { color?: ReturnType<typeof rgb> } = {},
) {
  const { size = 9 } = opts;
  drawText(ctx, str, xRight - alignedWidth(fontOf(ctx, opts), str, size), yTopDown, opts);
}

export function drawTextCenter(
  ctx: Ctx,
  str: string,
  xCenter: number,
  yTopDown: number,
  opts: TextOpts = {},
) {
  const { size = 9 } = opts;
  drawText(ctx, str, xCenter - alignedWidth(fontOf(ctx, opts), str, size) / 2, yTopDown, opts);
}

export function wrapText(font: PDFFont, text: string, maxWidth: number, size: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const trial = current ? current + " " + word : word;
    if (font.widthOfTextAtSize(trial, size) <= maxWidth) {
      current = trial;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawWrapped(
  ctx: Ctx,
  text: string,
  xPos: number,
  yTopDown: number,
  maxWidth: number,
  opts: TextOpts & { lineGap?: number } = {},
): number {
  const { size = 7, lineGap = 2 } = opts;
  const lines = wrapText(fontOf(ctx, opts), text, maxWidth, size);
  let yPos = yTopDown;
  for (const line of lines) {
    drawText(ctx, line, xPos, yPos, { ...opts, size });
    yPos += size + lineGap;
  }
  return yPos;
}

export function drawBox(
  ctx: Ctx,
  xPos: number,
  yTopDown: number,
  width: number,
  height: number,
  opts: {
    fill?: ReturnType<typeof rgb>;
    borderColor?: ReturnType<typeof rgb>;
    borderWidth?: number;
  } = {},
) {
  const { fill, borderColor = BLACK, borderWidth = 0.5 } = opts;
  ctx.page.drawRectangle({
    x: xPos,
    y: PAGE_H - yTopDown - height,
    width: width,
    height: height,
    color: fill,
    borderColor,
    borderWidth,
  });
}

export function drawLine(
  ctx: Ctx,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  opts: { thickness?: number } = {},
) {
  const { thickness = 0.5 } = opts;
  ctx.page.drawLine({
    start: { x: x1, y: PAGE_H - y1 },
    end: { x: x2, y: PAGE_H - y2 },
    thickness,
    color: BLACK,
  });
}
