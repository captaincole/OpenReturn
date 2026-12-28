/* What the layouts of an issuer share: numbers as issuers print them, text that stays inside its box, and the made-up line. */

import { rgb, type PDFFont } from "@cantoo/pdf-lib";
import { PAGE_H, drawText, fmtMoney, widthOf, wrapText, type Ctx } from "./draw.js";

type DrawOpts = NonNullable<Parameters<typeof drawText>[4]>;

export const moneyOrBlank = (amount: number | undefined): string =>
  amount === undefined ? "" : fmtMoney(amount);

/* 412386.52: many payroll systems print no commas. */
export const plainMoney = (amount: number | undefined): string =>
  moneyOrBlank(amount).replace(/,/g, "");

/* XXX-XX-9101: a recipient's copy may show only the last four digits. */
export const maskTin = (tin: string): string => tin.replace(/\d(?=(?:\D*\d){4})/g, "X");

const SMALLEST = 4.5;

/* The largest size at which the text takes no more than so many lines. Too long at 4.5 points: an error. */
function fitLines(font: PDFFont, text: string, width: number, size: number, maxLines: number) {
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

/* The line at the foot of each page. */
export function markAsMadeUp(ctx: Ctx) {
  const mark = "Made-up document for software tests. Not a real person, business or tax form.";
  for (const page of ctx.page.doc.getPages())
    drawText({ ...ctx, page }, mark, 36, PAGE_H - 14, { size: 5, color: rgb(0.6, 0.6, 0.6) });
}
