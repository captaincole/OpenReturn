/*
 * An IRA or plan custodian's statement in place of Form 1099-R: a dark band, then
 * a block for each distribution with every box in two lists of dotted lines.
 * The samples it was compared with are in README.md.
 */

import { rgb } from "@cantoo/pdf-lib";
import {
  PAGE_H,
  PAGE_W,
  drawBox,
  drawLine,
  drawText,
  drawTextRight,
  drawWrapped,
  fmtMoney,
  widthOf,
  type Ctx,
} from "./draw.js";
import type { Distribution, PrintedDistribution } from "./form1099R.js";
import type { DocumentParties, DrawLayout } from "./layout.js";
import { drawFitted, maskTin } from "./printing.js";

const NAVY = rgb(0.11, 0.2, 0.36);
const PALE = rgb(0.92, 0.94, 0.97);
const WHITE = rgb(1, 1, 1);

const X_LEFT = 36;
const X_END = 576;
const Y_BOTTOM = 706;

/* A line of a list: the box number, its label and where its value is. */
type Line = [box: string, label: string, field: string];

const LEFT: Line[] = [
  ["1", "Gross distribution", "box1"],
  ["2a", "Taxable amount", "box2a"],
  ["2b", "Taxable amount not determined", "box2b.taxableAmountNotDetermined"],
  ["", "Total distribution", "box2b.totalDistribution"],
  ["3", "Capital gain (included in box 2a)", "box3"],
  ["4", "Federal income tax withheld", "box4"],
  ["5", "Employee/designated Roth contrib. or insurance", "box5"],
  ["6", "Net unrealized appreciation in securities", "box6"],
  ["7", "Distribution code(s)", "box7"],
  ["", "IRA/SEP/SIMPLE", "box7IraSepSimple"],
  ["8", "Other", "box8"],
  ["", "Other, percentage", "box8Percent"],
];
const RIGHT: Line[] = [
  ["9a", "Your percentage of total distribution", "box9a"],
  ["9b", "Total employee contributions", "box9b"],
  ["10", "Amount allocable to IRR within 5 years", "box10"],
  ["11", "1st year of designated Roth contributions", "box11"],
  ["12", "FATCA filing requirement", "box12"],
  ["13", "Date of payment", "box13"],
  ["14", "State tax withheld", "box14"],
  ["15", "State/Payer's state no.", "box15"],
  ["16", "State distribution", "box16"],
  ["17", "Local tax withheld", "box17"],
  ["18", "Name of locality", "box18"],
  ["19", "Local distribution", "box19"],
];
const CHECKBOXES = [
  "box2b.taxableAmountNotDetermined",
  "box2b.totalDistribution",
  "box7IraSepSimple",
  "box12",
];
const PERCENTAGES = ["box8Percent", "box9a"];

const LINE = 11;
const BLOCK = 34 + LEFT.length * LINE;

/* What the codes of box 7 mean, in short. */
const CODES: Record<string, string> = {
  1: "Early distribution, no known exception",
  2: "Early distribution, exception applies",
  3: "Disability",
  4: "Death",
  7: "Normal distribution",
  8: "Excess contributions plus earnings, taxable this year",
  B: "Designated Roth account distribution",
  G: "Direct rollover",
  H: "Direct rollover from a designated Roth account to a Roth IRA",
  J: "Early distribution from a Roth IRA",
  N: "Recharacterized IRA contribution made for this year",
  P: "Excess contributions plus earnings, taxable last year",
  Q: "Qualified distribution from a Roth IRA",
  R: "Recharacterized IRA contribution made for last year",
  S: "Early distribution from a SIMPLE IRA in the first two years",
  T: "Roth IRA distribution, exception applies",
};

type Value = string | number | boolean | undefined;

function valueOf(form: Distribution, field: string): Value {
  const [, inside] = field.split(".");
  if (inside === undefined) return form[field as keyof Distribution] as Value;
  return form.box2b?.[inside as keyof NonNullable<Distribution["box2b"]>];
}

function textOf(field: string, value: Value): string {
  if (typeof value !== "number") return String(value ?? "");
  if (PERCENTAGES.includes(field)) return `${value}%`;
  return field === "box11" ? String(value) : `$${fmtMoney(value)}`;
}

function drawBand(ctx: Ctx, payerName: string, taxYear: number) {
  drawBox(ctx, 0, 0, PAGE_W, 46, { fill: NAVY, borderWidth: 0 });
  drawFitted(ctx, payerName, X_LEFT, 15, 350, {
    size: 15,
    bold: true,
    color: WHITE,
    field: "issuer.name",
  });
  drawTextRight(ctx, `${taxYear} Retirement Tax Statement`, X_END, 13, {
    size: 11,
    bold: true,
    color: WHITE,
  });
  drawTextRight(ctx, "Form 1099-R", X_END, 27, { size: 9, color: WHITE });
}

function drawCheck(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  checked: boolean | undefined,
  field: string,
) {
  drawBox(ctx, xPos, yPos, 7.5, 7.5);
  if (checked === true) drawText(ctx, "X", xPos + 1.4, yPos + 0.3, { size: 7, bold: true, field });
}

function drawParties(ctx: Ctx, form: PrintedDistribution, parties: DocumentParties) {
  const { issuer, recipient, accountNumber } = parties;
  const block = (xPos: number, title: string, lines: Array<[string | undefined, string]>) => {
    drawText(ctx, title, xPos, 60, { size: 7, bold: true, color: NAVY });
    lines.forEach(([text, field], index) =>
      drawFitted(ctx, text ?? "", xPos, 71 + index * 11.5, 256, { size: 9, field }),
    );
  };
  block(X_LEFT, "RECIPIENT", [
    [recipient.name, "recipient.name"],
    [recipient.street, "recipient.street"],
    [recipient.cityStateZip, "recipient.cityStateZip"],
  ]);
  block(316, "PAYER", [
    [form.payerName, "issuer.name"],
    [issuer.street, "issuer.street"],
    [issuer.cityStateZip, "issuer.cityStateZip"],
    [issuer.phone, "issuer.phone"],
  ]);
  drawBox(ctx, X_LEFT, 122, X_END - X_LEFT, 26, { fill: PALE, borderWidth: 0 });
  const numbers: Array<[xPos: number, label: string, text: string, field: string]> = [
    [X_LEFT + 6, "Account number", accountNumber ?? "", "accountNumber"],
    [230, "Recipient's TIN", maskTin(recipient.tin), "recipient.tin"],
    [316, "Payer's TIN", form.payerTin ?? "", "issuer.tin"],
  ];
  for (const [xPos, label, text, field] of numbers) {
    drawText(ctx, label, xPos, 125, { size: 6.5 });
    drawFitted(ctx, text, xPos, 134, 180, { size: 9.5, bold: true, field });
  }
  drawText(ctx, "CORRECTED (if checked)", 470, 131, { size: 7 });
  drawCheck(ctx, 556, 131, form.corrected, "corrected");
}

function drawTitle(ctx: Ctx, yPos: number) {
  drawText(
    ctx,
    "Distributions From Pensions, Annuities, Retirement or Profit-Sharing Plans, IRAs, Insurance Contracts, etc.",
    X_LEFT,
    yPos,
    { size: 9, bold: true, color: NAVY },
  );
  drawText(ctx, "Copy B, for the recipient. Substitute statement.", X_LEFT, yPos + 12, { size: 7 });
  drawTextRight(ctx, "OMB No. 1545-0119", X_END, yPos + 12, { size: 7 });
}

/* 4   Federal income tax withheld ........ $2,400.00 */
function drawLines(
  ctx: Ctx,
  lines: Line[],
  form: Distribution,
  path: string,
  [xPos, yPos]: [number, number],
) {
  const xEnd = xPos + 252;
  lines.forEach(([box, label, field], index) => {
    const yLine = yPos + index * LINE;
    const value = valueOf(form, field);
    /* The two amounts a reader looks for first. */
    const bold = field === "box1" || field === "box4";
    const font = bold ? ctx.bold : ctx.reg;
    drawText(ctx, box, xPos, yLine, { size: 7.5, bold });
    drawText(ctx, label, xPos + 16, yLine, { size: 7.5, bold });
    let width = 7.5;
    if (CHECKBOXES.includes(field)) {
      drawCheck(ctx, xEnd - width, yLine - 0.5, value === true, `${path}${field}`);
    } else {
      const text = textOf(field, value);
      const style = { size: 8.5, bold, right: true, field: `${path}${field}` };
      drawFitted(ctx, text, xEnd - 92, yLine - 1, 92, style);
      width = Math.min(widthOf(font, text, 8.5), 92);
    }
    const xDots = xEnd - width - 3;
    const room = xDots - (xPos + 19 + widthOf(font, label, 7.5));
    const dots = Math.floor(room / widthOf(ctx.reg, ".", 6));
    if (dots > 2) drawTextRight(ctx, ".".repeat(dots), xDots, yLine + 1.5, { size: 6 });
  });
}

/* One distribution: a Form 1099-R of its own. */
function drawDistribution(ctx: Ctx, form: Distribution, path: string, title: string, yPos: number) {
  const height = BLOCK - 8;
  drawBox(ctx, X_LEFT, yPos, X_END - X_LEFT, 14, { fill: PALE, borderWidth: 0 });
  drawBox(ctx, X_LEFT, yPos, X_END - X_LEFT, height, { borderWidth: 0.8, borderColor: NAVY });
  drawText(ctx, title, X_LEFT + 6, yPos + 3, { size: 8, bold: true });
  if (form.planName !== undefined) {
    drawText(ctx, "Plan", 150, yPos + 3.5, { size: 7.5 });
    drawFitted(ctx, form.planName, 172, yPos + 3, 398, { size: 8, field: `${path}planName` });
  }
  drawLine(ctx, 306, yPos + 14, 306, yPos + height);
  drawLines(ctx, LEFT, form, path, [X_LEFT + 6, yPos + 20]);
  drawLines(ctx, RIGHT, form, path, [316, yPos + 20]);
}

/* The codes on this statement, each with its meaning. */
function drawLegend(ctx: Ctx, forms: Distribution[], yPos: number) {
  const codes = [...new Set(forms.flatMap(({ box7 }) => box7.split("")))].filter(
    (code) => code in CODES,
  );
  const width = X_END - X_LEFT;
  let yLine = yPos;
  if (codes.length > 0) {
    const meanings = codes.map((code) => `${code} = ${CODES[code]}`).join(";  ");
    const legend = `Box 7 codes on this statement:  ${meanings}.`;
    yLine = drawWrapped(ctx, legend, X_LEFT, yPos, width, { size: 7.5 }) + 4;
  }
  const notice =
    "Report this income on your federal tax return. If this statement shows federal income tax withheld in box 4, attach this copy to your return. This information is being furnished to the IRS. Each block above is a separate Form 1099-R.";
  drawWrapped(ctx, notice, X_LEFT, yLine, width, { size: 7.5 });
}

export const distributionCustodian: DrawLayout<PrintedDistribution> = (
  ctx,
  form,
  parties,
  taxYear,
) => {
  const forms: Distribution[] = [form, ...(form.more ?? [])];
  drawBand(ctx, form.payerName, taxYear);
  drawParties(ctx, form, parties);
  drawTitle(ctx, 160);
  let yPos = 184;
  forms.forEach((distribution, index) => {
    if (yPos + BLOCK > Y_BOTTOM) {
      ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
      drawBand(ctx, form.payerName, taxYear);
      yPos = 62;
    }
    const path = index === 0 ? "" : `more.${index - 1}.`;
    const title = `Distribution ${index + 1} of ${forms.length}`;
    drawDistribution(ctx, distribution, path, title, yPos);
    yPos += BLOCK;
  });
  drawLegend(ctx, forms, yPos + 2);
};
