/*
 * A payroll provider's W-2: a summary that leads from gross pay to the boxes,
 * then two copies of the form, one under the other. Values are in Courier.
 * The samples it was compared with are in README.md.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { W2FactValue } from "../../../src/facts/index.js";
import { PAGE_H, PAGE_W, SHADE, drawBox, drawLine, drawText, fmtMoney, type Ctx } from "./draw.js";
import {
  BOX_13,
  OMB_NUMBER,
  checkRoom,
  w2People,
  type Person,
  type ProviderW2Options,
} from "./printedW2.js";
import { drawFitted, markAsMadeUp, moneyOrBlank } from "./printing.js";
import { earningsRows, summaryColumns, type W2Earnings } from "./w2EarningsSummary.js";

export interface StackedW2Options extends ProviderW2Options {
  earnings: W2Earnings;
}

const X0 = 36;
const X_WAGES = 296;
const X_RIGHT = 436;
const X_END = 576;
const ROW = 24;

const COPIES = [
  "Copy B - To Be Filed With Employee's FEDERAL Tax Return",
  "Copy 2 - To Be Filed With Employee's State, City, or Local Income Tax Return",
];

/* The page with its labels, and the same page with typewriter values. */
interface Pens {
  label: Ctx;
  value: Ctx;
}

type Area = [xPos: number, yPos: number, xEnd: number, height: number];

/* A cell with its value at the foot. An amount is on the right. */
function drawCell(
  pens: Pens,
  [xPos, yPos, xEnd, height]: Area,
  label: string,
  value: number | string = "",
) {
  drawBox(pens.label, xPos, yPos, xEnd - xPos, height, { borderWidth: 0.6 });
  drawText(pens.label, label, xPos + 3, yPos + 2, { size: 5.5 });
  const isMoney = typeof value === "number";
  const text = isMoney ? fmtMoney(value) : value;
  const style = { size: 9.5, right: isMoney };
  drawFitted(pens.value, text, xPos + 5, yPos + height - 12, xEnd - xPos - 10, style);
}

function drawAddress(pens: Pens, yPos: number, label: string, person: Person) {
  drawCell(pens, [X0, yPos, X_WAGES, 2 * ROW], label);
  const line = (text: string, yLine: number, maxLines = 1) =>
    drawFitted(pens.value, text, X0 + 5, yLine, X_WAGES - X0 - 10, {
      size: 8.5,
      maxLines,
      lineGap: 1,
    });
  const yStreet = line(person.name, yPos + 9, 2);
  line(person.cityStateZip, line(person.street, yStreet));
}

function drawWages(pens: Pens, w2: W2FactValue, controlNumber: string | undefined, yPos: number) {
  const { employer, employee } = w2People(w2);
  drawCell(pens, [X0, yPos, 112, ROW], "a  Employee's SSN", employee.tin);
  drawCell(pens, [112, yPos, 184, ROW], "b  Employer's EIN", employer.tin);
  drawCell(pens, [184, yPos, X_WAGES, ROW], "d  Control number", controlNumber);
  drawAddress(pens, yPos + ROW, "c  Employer's name, address, and ZIP code", employer);
  drawAddress(pens, yPos + 3 * ROW, "e, f  Employee's name, address, and ZIP code", employee);
  const rows: Array<[string, number | undefined, string, number | undefined]> = [
    ["1  Wages, tips, other compensation", w2.box1, "2  Federal income tax withheld", w2.box2],
    ["3  Social security wages", w2.box3, "4  Social security tax withheld", w2.box4],
    ["5  Medicare wages and tips", w2.box5, "6  Medicare tax withheld", w2.box6],
    ["7  Social security tips", w2.box7, "8  Allocated tips", w2.box8],
    ["10  Dependent care benefits", w2.box10, "11  Nonqualified plans", w2.box11],
  ];
  rows.forEach(([leftLabel, left, rightLabel, right], index) => {
    const yRow = yPos + index * ROW;
    drawCell(pens, [X_WAGES, yRow, X_RIGHT, ROW], leftLabel, left);
    drawCell(pens, [X_RIGHT, yRow, X_END, ROW], rightLabel, right);
  });
}

/* Boxes 12, 13 and 14, side by side. */
function drawCodes(pens: Pens, { box12 = [], box13, box14 = [] }: W2FactValue, yPos: number) {
  const { label: ctx, value: typed } = pens;
  const height = 58;
  const xBox14 = 390;
  drawCell(pens, [X0, yPos, X_WAGES, height], "12  See instructions for box 12");
  box12.forEach(({ code, amount }, index) => {
    const xSlot = X0 + 4 + Math.floor(index / 4) * 128;
    const yLine = yPos + 10 + (index % 4) * 11.5;
    if (index < 4) drawText(ctx, `12${"abcd"[index]}`, xSlot, yLine + 1.5, { size: 6 });
    drawText(typed, code, xSlot + 18, yLine, { size: 8.5 });
    drawFitted(typed, fmtMoney(amount), xSlot + 34, yLine, 86, { size: 8.5, right: true });
  });
  drawCell(pens, [X_WAGES, yPos, xBox14, height], "13");
  BOX_13.forEach(([key, label], index) => {
    const yLine = yPos + 12 + index * 14;
    drawBox(ctx, X_WAGES + 5, yLine, 8, 8, { borderWidth: 0.6 });
    drawText(ctx, label, X_WAGES + 17, yLine + 1, { size: 6 });
    if (box13?.[key] === true) drawText(typed, "X", X_WAGES + 6.6, yLine + 0.2, { size: 8 });
  });
  drawCell(pens, [xBox14, yPos, X_END, height], "14  Other");
  box14.forEach(({ label, amount }, index) => {
    const yLine = yPos + 8.5 + index * 7.8;
    drawFitted(typed, label, xBox14 + 5, yLine, 104, { size: 7.5 });
    drawFitted(typed, fmtMoney(amount), xBox14 + 113, yLine, 68, { size: 7.5, right: true });
  });
}

/* Boxes 15 to 20. The value is on the first of three lines. */
function drawStates(
  pens: Pens,
  w2: W2FactValue,
  employerStateId: string | undefined,
  yPos: number,
) {
  const cells: Array<[xPos: number, xEnd: number, label: string, value?: number | string]> = [
    [X0, 62, "15  State", w2.box15],
    [62, 156, "Employer's state ID number", employerStateId],
    [156, 246, "16  State wages, tips, etc.", w2.box16],
    [246, 330, "17  State income tax", w2.box17],
    [330, 420, "18  Local wages, tips, etc."],
    [420, 498, "19  Local income tax", w2.box19],
    [498, X_END, "20  Locality name", w2.box20],
  ];
  for (const [xPos, xEnd, label, value = ""] of cells) {
    drawCell(pens, [xPos, yPos, xEnd, 40], label);
    const isMoney = typeof value === "number";
    const text = isMoney ? fmtMoney(value) : value;
    const style = { size: 8.5, right: isMoney };
    drawFitted(pens.value, text, xPos + 4, yPos + 9, xEnd - xPos - 8, style);
  }
}

function drawCopy(
  pens: Pens,
  w2: W2FactValue,
  { taxYear = 2025, controlNumber, employerStateId }: ProviderW2Options,
  yPos: number,
  copy: string,
) {
  const { label: ctx } = pens;
  drawBox(ctx, X0, yPos, X_END - X0, 16, { fill: SHADE, borderWidth: 0.6 });
  drawText(ctx, `W-2  ${taxYear}`, X0 + 4, yPos + 2.5, { size: 11, bold: true });
  drawText(ctx, "Wage and Tax Statement", X0 + 64, yPos + 2.5, { size: 6, bold: true });
  drawText(ctx, OMB_NUMBER, X0 + 64, yPos + 9.5, { size: 5 });
  drawText(ctx, copy, X0 + 144, yPos + 5, { size: 6.5, bold: true });
  drawText(ctx, "Department of the Treasury - Internal Revenue Service", 440, yPos + 9, {
    size: 5,
  });
  drawWages(pens, w2, controlNumber, yPos + 16);
  drawCodes(pens, w2, yPos + 136);
  drawStates(pens, w2, employerStateId, yPos + 194);
}

/* From gross pay to the boxes. Returns the y below the last row. */
function drawSummary(ctx: Ctx, w2: W2FactValue, earnings: W2Earnings, taxYear: number): number {
  const name = { size: 9, bold: true, right: true };
  drawText(ctx, `${taxYear} W-2 and Earnings Summary`, X0, 22, { size: 14, bold: true });
  drawFitted(ctx, w2People(w2).employee.name, 330, 22, X_END - 330, name);
  drawText(ctx, "Your gross pay was adjusted as follows to produce your Form W-2.", X0, 44, {
    size: 8,
  });
  const columns = summaryColumns(w2);
  const rows = earningsRows(w2, earnings);
  if (rows.length > 17) throw new Error(`the summary has ${rows.length} rows, room for 17`);
  const width = 76;
  const xCell = (column: number) => X_END - (columns.length - column) * width;
  columns.forEach(({ box, title }, column) => {
    const style = { size: 7, bold: true, right: true };
    drawFitted(ctx, title, xCell(column), 58, width - 2, style);
    drawFitted(ctx, `Box ${box.slice(3)} of W-2`, xCell(column), 66, width - 2, style);
  });
  drawLine(ctx, X0, 76, X_END, 76, { thickness: 1 });

  const step = Math.min(12, 150 / (rows.length + 1));
  rows.forEach(({ label, cells }, index) => {
    const yRow = 80 + index * step;
    drawFitted(ctx, label, X0, yRow, xCell(0) - X0, { size: 8 });
    cells.forEach((amount, column) => {
      const text = amount === undefined ? "N/A" : fmtMoney(amount);
      drawFitted(ctx, text, xCell(column), yRow, width - 2, { size: 8, right: true });
    });
  });
  const yTotal = 80 + rows.length * step + 1;
  drawLine(ctx, X0, yTotal - 1.5, X_END, yTotal - 1.5);
  drawText(ctx, "Reported W-2 wages", X0, yTotal + 1, { size: 8.5, bold: true });
  columns.forEach(({ amount }, column) => {
    const style = { size: 8.5, bold: true, right: true };
    drawFitted(ctx, fmtMoney(amount), xCell(column), yTotal + 1, width - 2, style);
  });
  return yTotal + 12;
}

/* One line with the taxes withheld, each with its box. */
function drawTaxes(ctx: Ctx, w2: W2FactValue, yPos: number) {
  const taxes: Array<[label: string, amount: number | undefined]> = [
    ["Federal income tax, Box 2", w2.box2],
    ["Social Security tax, Box 4", w2.box4],
    ["Medicare tax, Box 6", w2.box6],
  ];
  if (w2.box17 !== undefined) taxes.push([`${w2.box15 ?? "State"} income tax, Box 17`, w2.box17]);
  drawBox(ctx, X0, yPos, X_END - X0, 22, { fill: SHADE, borderWidth: 0 });
  drawText(ctx, "Taxes withheld", X0 + 4, yPos + 7, { size: 7.5, bold: true });
  taxes.forEach(([label, amount], index) => {
    const xPos = X0 + 66 + index * 110;
    drawFitted(ctx, label, xPos, yPos + 3, 106, { size: 6 });
    drawText(ctx, moneyOrBlank(amount), xPos, yPos + 10.5, { size: 8.5 });
  });
}

export async function formW2StackedPdf(
  w2: W2FactValue,
  options: StackedW2Options,
): Promise<Uint8Array> {
  /* An employee's copy may show more than four codes in box 12 (Pub. 1141, section 2.3.15). */
  checkRoom(w2, { box12: 8, box14: 6 });
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const label: Ctx = {
    page,
    reg: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
  const value: Ctx = {
    page,
    reg: await doc.embedFont(StandardFonts.Courier),
    bold: await doc.embedFont(StandardFonts.CourierBold),
    italic: await doc.embedFont(StandardFonts.CourierOblique),
  };
  const ySummary = drawSummary(label, w2, options.earnings, options.taxYear ?? 2025);
  drawTaxes(label, w2, ySummary + 4);
  COPIES.forEach((copy, place) => drawCopy({ label, value }, w2, options, 278 + place * 246, copy));
  markAsMadeUp(label);
  return doc.save();
}
