/*
 * What the layouts with their own look share: two more typefaces, numbers the way
 * issuers print them, and text that stays inside its box.
 */

import { PDFFont, StandardFontEmbedder, StandardFonts } from "@cantoo/pdf-lib";
import { alignedWidth, drawText, fmtMoney, widthOf, wrapText, type Ctx } from "./draw.js";

type DrawOpts = NonNullable<Parameters<typeof drawText>[4]>;

type FontName = Parameters<typeof StandardFontEmbedder.for>[0];

const TYPEFACES = {
  Courier: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique],
  Times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic],
} as const;

/* The same page and recorder in another typeface. PDFDocument.embedFont() is async; this is not. */
export function withTypeface(ctx: Ctx, typeface: keyof typeof TYPEFACES): Ctx {
  const { doc } = ctx.page;
  const [reg, bold, italic] = TYPEFACES[typeface].map((name) => {
    /* The two libraries name the same 14 fonts in two enums. */
    const embedder = StandardFontEmbedder.for(name as unknown as FontName);
    const ref = embedder.embedIntoContext(doc.context, doc.context.nextRef());
    return PDFFont.of(ref, doc, embedder);
  });
  return { ...ctx, reg, bold, italic };
}

export const moneyOrBlank = (amount: number | undefined): string =>
  amount === undefined ? "" : fmtMoney(amount);

/* 412386.52: many payroll systems print no commas. */
export const plainMoney = (amount: number | undefined): string =>
  moneyOrBlank(amount).replace(/,/g, "");

/* XXX-XX-9101: a recipient's copy may show only the last four digits. */
export const maskTin = (tin: string): string => tin.replace(/\d(?=(?:\D*\d){4})/g, "X");

const SMALLEST = 4.5;

/* The largest size at which the text takes no more than so many lines. Too long at 4.5 points: an error. */
export function fitLines(
  font: PDFFont,
  text: string,
  width: number,
  size: number,
  maxLines = 1,
): { size: number; lines: string[] } {
  for (let trial = size; trial >= SMALLEST; trial -= 0.25) {
    const lines = wrapText(font, text, width, trial);
    if (lines.length <= maxLines && lines.every((line) => widthOf(font, line, trial) <= width))
      return { size: trial, lines };
  }
  throw new Error(`"${text}" does not fit in ${width} points on ${maxLines} line(s)`);
}

/* A value inside its width: smaller first, then on more lines. Returns the y below the last line. */
export function drawFitted(
  ctx: Ctx,
  text: string,
  xPos: number,
  yPos: number,
  width: number,
  opts: DrawOpts & { maxLines?: number; right?: boolean; lineGap?: number } = {},
): number {
  const { maxLines = 1, right = false, lineGap = 2, ...style } = opts;
  if (text === "") return yPos;
  const font = style.bold ? ctx.bold : style.italic ? ctx.italic : ctx.reg;
  const wanted = style.size ?? 9;
  const { size, lines } = fitLines(font, text, width, wanted, maxLines);
  lines.forEach((line, index) => {
    const xLine = right ? xPos + width - widthOf(font, line, size) : xPos;
    /* A smaller text keeps the baseline of the full size. */
    drawText(ctx, line, xLine, yPos + wanted - size + index * (size + lineGap), { ...style, size });
  });
  return yPos + wanted - size + lines.length * (size + lineGap);
}

export interface TextPart {
  text: string;
  field?: string;
}

/* One string in one piece, with each part that names a field recorded on its own. `right`: x is its end. */
export function drawParts(
  ctx: Ctx,
  parts: TextPart[],
  xPos: number,
  yPos: number,
  { right, ...opts }: DrawOpts & { right?: boolean } = {},
) {
  const { size = 9 } = opts;
  const font = opts.bold ? ctx.bold : opts.italic ? ctx.italic : ctx.reg;
  const whole = parts.map(({ text }) => text).join("");
  const xStart = right ? xPos - alignedWidth(font, whole, size) : xPos;
  drawText(ctx, whole, xStart, yPos, opts);
  const page = ctx.page.doc.getPages().indexOf(ctx.page) + 1;
  const height = size * 0.72;
  let xPart = xStart;
  for (const { text, field } of parts) {
    const width = widthOf(font, text, size);
    if (field !== undefined && text !== "")
      ctx.drawn?.push({ field, text, page, box: [xPart, yPos + size - height, width, height] });
    xPart += width;
  }
}
