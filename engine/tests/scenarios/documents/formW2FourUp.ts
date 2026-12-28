/*
 * A payroll provider's W-2: four copies on one sheet that the employee tears
 * apart. Boxes 1 to 6 come first, values are bold, amounts have no commas and
 * names are in capitals. The samples it was compared with are in README.md.
 */

import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import type { W2FactValue } from "../../../src/facts/index.js";
import { PAGE_H, PAGE_W, drawBox, drawText, type Ctx } from "./draw.js";
import {
  BOX_13,
  OMB_NUMBER,
  checkRoom,
  w2People,
  type Person,
  type ProviderW2Options,
} from "./printedW2.js";
import { drawFitted, markAsMadeUp, maskTin, plainMoney } from "./printing.js";

const WIDTH = 278;
const HALF = WIDTH / 2;
/* Box 9 is not in use: the providers shade it. */
const GREY = rgb(0.75, 0.75, 0.75);

const COPIES = [
  "Copy B to be filed with employee's Federal Income Tax Return.",
  "Copy 2 to be filed with employee's State Income Tax Return.",
  "Copy 2 to be filed with employee's City or Local Income Tax Return.",
  "Copy C for employee's records.",
];

interface Cell {
  xPos: number;
  yPos: number;
  width: number;
  height: number;
  label: string;
}

/* A cell with its value at the foot. An amount is on the right. */
function drawCell(
  ctx: Ctx,
  { xPos, yPos, width, height, label }: Cell,
  value: number | string = "",
) {
  drawBox(ctx, xPos, yPos, width, height, { borderWidth: 0.4 });
  drawText(ctx, label, xPos + 2, yPos + 1.5, { size: 4.8 });
  const isMoney = typeof value === "number";
  const text = isMoney ? plainMoney(value) : value;
  const style = { size: 8, bold: true, right: isMoney };
  drawFitted(ctx, text, xPos + 4, yPos + height - 10.5, width - 8, style);
}

/* Two cells side by side. */
function drawPair(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  height: number,
  cells: Array<[label: string, value?: number | string]>,
) {
  cells.forEach(([label, value], index) =>
    drawCell(ctx, { xPos: xPos + index * HALF, yPos, width: HALF, height, label }, value),
  );
}

function drawAddress(ctx: Ctx, xPos: number, yPos: number, label: string, person: Person) {
  drawCell(ctx, { xPos, yPos, width: WIDTH, height: 46, label });
  const line = (text: string, yLine: number, maxLines = 1) =>
    drawFitted(ctx, text.toUpperCase(), xPos + 8, yLine, WIDTH - 16, {
      size: 7.5,
      bold: true,
      maxLines,
      lineGap: 1.5,
    });
  const yStreet = line(person.name, yPos + 9, 2);
  line(person.cityStateZip, line(person.street, yStreet));
}

/* Boxes 11 and 14 on the left, 12 and 13 on the right. */
function drawCodes(ctx: Ctx, w2: W2FactValue, xPos: number, yPos: number) {
  const { box11, box12 = [], box13, box14 = [] } = w2;
  drawPair(ctx, xPos, yPos, 18, [["11 Nonqualified plans", box11]]);
  drawCell(ctx, { xPos, yPos: yPos + 18, width: HALF, height: 56, label: "14 Other" });
  box14.forEach(({ label, amount }, index) => {
    const yLine = yPos + 26 + index * 9;
    const style = { size: 7, bold: true };
    drawFitted(ctx, label, xPos + 4, yLine, 74, style);
    drawFitted(ctx, plainMoney(amount), xPos + 80, yLine, HALF - 84, { ...style, right: true });
  });
  const xRight = xPos + HALF;
  ["12a See instr. for box 12", "12b", "12c", "12d"].forEach((label, index) => {
    const yLine = yPos + index * 13;
    drawCell(ctx, { xPos: xRight, yPos: yLine, width: HALF, height: 13, label });
    const entry = box12[index];
    if (!entry) return;
    const style = { size: 7.5, bold: true, right: true };
    drawText(ctx, entry.code, xRight + 64, yLine + 3.5, { size: 7.5, bold: true });
    drawFitted(ctx, plainMoney(entry.amount), xRight + 80, yLine + 3.5, HALF - 84, style);
  });
  const labels = ["13 Stat. emp.", "Ret. plan", "3rd party sick pay"];
  const width = HALF / 3;
  BOX_13.forEach(([key], index) => {
    const xCell = xRight + index * width;
    drawCell(ctx, { xPos: xCell, yPos: yPos + 52, width, height: 22, label: labels[index] });
    if (box13?.[key] === true)
      drawText(ctx, "X", xCell + width / 2 - 3, yPos + 62, { size: 9, bold: true });
  });
}

/* Boxes 15 to 20. The value is on the first of two lines, as on the form. */
function drawStateRow(
  ctx: Ctx,
  xStart: number,
  yPos: number,
  cells: Array<[width: number, label: string, value?: number | string]>,
) {
  let xPos = xStart;
  for (const [width, label, value] of cells) {
    drawCell(ctx, { xPos, yPos, width, height: 28, label });
    const isMoney = typeof value === "number";
    const text = isMoney ? plainMoney(value) : (value ?? "");
    const style = { size: 7.5, bold: true, right: isMoney };
    drawFitted(ctx, text, xPos + 4, yPos + 8.5, width - 8, style);
    xPos += width;
  }
}

function drawTitle(ctx: Ctx, xPos: number, yPos: number, copy: string, taxYear: number) {
  drawText(ctx, "Form", xPos + 2, yPos + 5, { size: 6 });
  drawText(ctx, "W-2", xPos + 18, yPos + 2, { size: 11, bold: true });
  drawText(ctx, "Wage and Tax Statement", xPos + 46, yPos + 5, { size: 7.5, bold: true });
  drawText(ctx, String(taxYear), xPos + 144, yPos + 1, { size: 12, bold: true });
  drawText(ctx, OMB_NUMBER, xPos + 216, yPos + 3, { size: 5 });
  drawText(ctx, "Dept. of the Treasury — IRS", xPos + 204, yPos + 9, { size: 5 });
  drawText(ctx, copy, xPos + 2, yPos + 15, { size: 5.5 });
}

function drawCopy(
  ctx: Ctx,
  w2: W2FactValue,
  { taxYear = 2025, controlNumber, employerStateId }: ProviderW2Options,
  [xPos, yPos]: [number, number],
  copy: string,
) {
  const { employer, employee } = w2People(w2);
  drawPair(ctx, xPos, yPos, 20, [
    ["1 Wages, tips, other comp.", w2.box1],
    ["2 Federal income tax withheld", w2.box2],
  ]);
  drawPair(ctx, xPos, yPos + 20, 20, [
    ["3 Social security wages", w2.box3],
    ["4 Social security tax withheld", w2.box4],
  ]);
  drawPair(ctx, xPos, yPos + 40, 20, [
    ["5 Medicare wages and tips", w2.box5],
    ["6 Medicare tax withheld", w2.box6],
  ]);
  drawPair(ctx, xPos, yPos + 60, 18, [
    ["d Control number", controlNumber],
    ["Dept.           Corp.           Employer use only"],
  ]);
  drawAddress(ctx, xPos, yPos + 78, "c Employer's name, address, and ZIP code", employer);
  drawPair(ctx, xPos, yPos + 124, 18, [
    ["b Employer's FED ID number", employer.tin],
    ["a Employee's SSA number", maskTin(employee.tin)],
  ]);
  drawPair(ctx, xPos, yPos + 142, 18, [
    ["7 Social security tips", w2.box7],
    ["8 Allocated tips", w2.box8],
  ]);
  drawPair(ctx, xPos, yPos + 160, 18, [[""], ["10 Dependent care benefits", w2.box10]]);
  drawBox(ctx, xPos, yPos + 160, HALF, 18, { fill: GREY, borderWidth: 0.4 });
  drawCodes(ctx, w2, xPos, yPos + 178);
  drawAddress(ctx, xPos, yPos + 252, "e/f Employee's name, address and ZIP code", employee);
  drawStateRow(ctx, xPos, yPos + 298, [
    [28, "15 State", w2.box15],
    [84, "Employer's state ID no.", employerStateId],
    [84, "16 State wages, tips, etc.", w2.box16],
    [82, "17 State income tax", w2.box17],
  ]);
  drawStateRow(ctx, xPos, yPos + 326, [
    [94, "18 Local wages, tips, etc."],
    [92, "19 Local income tax", w2.box19],
    [92, "20 Locality name", w2.box20],
  ]);
  drawTitle(ctx, xPos, yPos + 354, copy, taxYear);
}

export async function formW2FourUpPdf(
  w2: W2FactValue,
  options: ProviderW2Options = {},
): Promise<Uint8Array> {
  checkRoom(w2, { box12: 4, box14: 5 });
  const doc = await PDFDocument.create();
  const ctx: Ctx = {
    page: doc.addPage([PAGE_W, PAGE_H]),
    reg: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
  COPIES.forEach((copy, place) => {
    const corner: [number, number] = [18 + (place % 2) * 298, 14 + Math.floor(place / 2) * 386];
    drawCopy(ctx, w2, options, corner, copy);
  });
  markAsMadeUp(ctx);
  return doc.save();
}
