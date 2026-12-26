/*
 * A payroll provider's W-2: four copies on one sheet that the employee tears
 * apart. Boxes 1 to 6 come first, values are bold, amounts have no commas and
 * names are in capitals. The copy the employee keeps hides most of the SSN.
 * The samples it was compared with are in README.md.
 */

import { rgb } from "@cantoo/pdf-lib";
import { PAGE_H, PAGE_W, drawBox, drawText, type Ctx } from "./draw.js";
import type { DrawLayout } from "./layout.js";
import {
  BOX_13,
  ombOfW2,
  w2People,
  w2Sheets,
  type Person,
  type PrintedW2,
  type W2Sheet,
} from "./printedW2.js";
import { drawFitted, maskTin, plainMoney } from "./printing.js";

/* What one sheet holds. The rest goes on a second sheet of four copies. */
const ROOM = { box12: 4, box14: 5, states: 2 };

const WIDTH = 278;
const HALF = WIDTH / 2;
const LABEL = 4.8;
/* Box 9 is not in use: the providers shade it. */
const GREY = rgb(0.75, 0.75, 0.75);

const OWN_COPY = "Copy C for employee's records.";
const COPIES = [
  "Copy B to be filed with employee's Federal Income Tax Return.",
  "Copy 2 to be filed with employee's State Income Tax Return.",
  "Copy 2 to be filed with employee's City or Local Income Tax Return.",
  OWN_COPY,
];

interface Cell {
  xPos: number;
  yPos: number;
  width: number;
  height: number;
  label: string;
}

function drawCell(
  ctx: Ctx,
  { xPos, yPos, width, height, label }: Cell,
  value?: { field: string; text: string; left?: boolean; size?: number },
) {
  drawBox(ctx, xPos, yPos, width, height, { borderWidth: 0.4 });
  drawText(ctx, label, xPos + 2, yPos + 1.5, { size: LABEL });
  if (!value) return;
  const { field, text, left = false, size = 8 } = value;
  const yText = yPos + height - size - 2.5;
  drawFitted(ctx, text, xPos + 4, yText, width - 8, { size, bold: true, field, right: !left });
}

/* Two cells side by side, each with an amount. */
function drawPair(
  ctx: Ctx,
  sheet: W2Sheet,
  xPos: number,
  yPos: number,
  height: number,
  cells: Array<[label: string, box?: keyof PrintedW2]>,
) {
  cells.forEach(([label, box], index) => {
    const cell = { xPos: xPos + index * HALF, yPos, width: HALF, height, label };
    const amount = box && (sheet.boxes[box] as number | undefined);
    drawCell(ctx, cell, box && { field: box, text: plainMoney(amount) });
  });
}

function drawAddress(ctx: Ctx, cell: Cell, person: Person, party: "issuer" | "recipient") {
  drawCell(ctx, cell);
  const xText = cell.xPos + 8;
  const line = (text: string, yPos: number, field: string, maxLines = 1) =>
    drawFitted(ctx, text.toUpperCase(), xText, yPos, WIDTH - 16, {
      size: 7.5,
      bold: true,
      maxLines,
      lineGap: 1.5,
      field: `${party}.${field}`,
    });
  const yStreet = line(person.name, cell.yPos + 9, "name", 2);
  const yCity = line(person.street, yStreet, "street");
  line(person.cityStateZip, yCity, "cityStateZip");
}

/* Boxes 11 and 14 on the left, 12 and 13 on the right. */
function drawCodes(ctx: Ctx, { boxes, box12, box14 }: W2Sheet, xPos: number, yPos: number) {
  drawPair(ctx, { boxes, box12, box14, states: [] }, xPos, yPos, 18, [
    ["11 Nonqualified plans", "box11"],
  ]);
  drawCell(ctx, { xPos, yPos: yPos + 18, width: HALF, height: 56, label: "14 Other" });
  box14.forEach((entry, index) => {
    const yLine = yPos + 26 + index * 9;
    const amount = plainMoney(entry.amount);
    drawFitted(ctx, amount, xPos + 80, yLine, HALF - 84, {
      size: 7,
      bold: true,
      right: true,
      field: entry.amountField,
    });
    drawFitted(ctx, entry.name, xPos + 4, yLine, 74, {
      size: 7,
      bold: true,
      field: entry.nameField,
    });
  });
  const xRight = xPos + HALF;
  ["12a See instr. for box 12", "12b", "12c", "12d"].forEach((label, index) => {
    const yLine = yPos + index * 13;
    drawCell(ctx, { xPos: xRight, yPos: yLine, width: HALF, height: 13, label });
    const entry = box12[index];
    if (!entry) return;
    const yText = yLine + 3.5;
    drawText(ctx, entry.name, xRight + 64, yText, {
      size: 7.5,
      bold: true,
      field: entry.nameField,
    });
    drawFitted(ctx, plainMoney(entry.amount), xRight + 80, yText, HALF - 84, {
      size: 7.5,
      bold: true,
      right: true,
      field: entry.amountField,
    });
  });
  const labels = ["13 Stat. emp.", "Ret. plan", "3rd party sick pay"];
  BOX_13.forEach(([key], index) => {
    const width = HALF / 3;
    const cell = {
      xPos: xRight + index * width,
      yPos: yPos + 52,
      width,
      height: 22,
      label: labels[index],
    };
    drawCell(ctx, cell);
    if (boxes.box13?.[key] === true)
      drawText(ctx, "X", cell.xPos + width / 2 - 3, cell.yPos + 10, {
        size: 9,
        bold: true,
        field: `box13.${key}`,
      });
  });
}

const STATE_COLUMNS = [
  { width: 28, box: "box15", label: "15 State" },
  { width: 84, box: "employerStateId", label: "Employer's state ID no." },
  { width: 84, box: "box16", label: "16 State wages, tips, etc." },
  { width: 82, box: "box17", label: "17 State income tax" },
] as const;
const LOCAL_COLUMNS = [
  { width: 94, box: "box18", label: "18 Local wages, tips, etc." },
  { width: 92, box: "box19", label: "19 Local income tax" },
  { width: 92, box: "box20", label: "20 Locality name" },
] as const;

/* A row of cells with one line for each state. */
function drawStateRow(
  ctx: Ctx,
  { states }: W2Sheet,
  columns: typeof STATE_COLUMNS | typeof LOCAL_COLUMNS,
  xStart: number,
  yPos: number,
) {
  let xPos = xStart;
  for (const { width, box, label } of columns) {
    drawCell(ctx, { xPos, yPos, width, height: 28, label });
    states.forEach((state, index) => {
      const value = state[box];
      const isMoney = typeof value === "number";
      drawFitted(
        ctx,
        isMoney ? plainMoney(value) : (value ?? ""),
        xPos + 4,
        yPos + 8.5 + index * 9,
        width - 8,
        {
          size: 7.5,
          bold: true,
          right: isMoney,
          field: `${state.path}${box}`,
        },
      );
    });
    xPos += width;
  }
}

function drawTitle(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  copy: string,
  taxYear: number,
  corrected?: boolean,
) {
  drawText(ctx, "Form", xPos + 2, yPos + 5, { size: 6 });
  drawText(ctx, "W-2", xPos + 18, yPos + 2, { size: 11, bold: true });
  drawText(ctx, "Wage and Tax Statement", xPos + 46, yPos + 5, { size: 7.5, bold: true });
  drawText(ctx, String(taxYear), xPos + 144, yPos + 1, { size: 12, bold: true });
  drawText(ctx, ombOfW2(taxYear), xPos + 216, yPos + 3, { size: 5 });
  drawText(ctx, "Dept. of the Treasury — IRS", xPos + 204, yPos + 9, { size: 5 });
  drawText(ctx, copy, xPos + 2, yPos + 15, { size: 5.5 });
  if (corrected === true)
    drawText(ctx, "CORRECTED", xPos + 216, yPos + 14.5, {
      size: 7.5,
      bold: true,
      field: "corrected",
    });
}

function drawCopy(
  ctx: Ctx,
  sheet: W2Sheet,
  { employer, employee }: { employer: Person; employee: Person },
  [xPos, yPos]: [number, number],
  taxYear: number,
  copy: string,
) {
  drawPair(ctx, sheet, xPos, yPos, 20, [
    ["1 Wages, tips, other comp.", "box1"],
    ["2 Federal income tax withheld", "box2"],
  ]);
  drawPair(ctx, sheet, xPos, yPos + 20, 20, [
    ["3 Social security wages", "box3"],
    ["4 Social security tax withheld", "box4"],
  ]);
  drawPair(ctx, sheet, xPos, yPos + 40, 20, [
    ["5 Medicare wages and tips", "box5"],
    ["6 Medicare tax withheld", "box6"],
  ]);
  const left = { xPos, width: HALF, height: 18 };
  drawCell(
    ctx,
    { ...left, yPos: yPos + 60, label: "d Control number" },
    { field: "controlNumber", text: sheet.boxes.controlNumber ?? "", left: true },
  );
  drawCell(ctx, {
    ...left,
    xPos: xPos + HALF,
    yPos: yPos + 60,
    label: "Dept.           Corp.           Employer use only",
  });
  const block = { xPos, width: WIDTH, height: 46 };
  drawAddress(
    ctx,
    { ...block, yPos: yPos + 78, label: "c Employer's name, address, and ZIP code" },
    employer,
    "issuer",
  );
  drawCell(
    ctx,
    { ...left, yPos: yPos + 124, label: "b Employer's FED ID number" },
    { field: "issuer.tin", text: employer.tin, left: true },
  );
  drawCell(
    ctx,
    { ...left, xPos: xPos + HALF, yPos: yPos + 124, label: "a Employee's SSA number" },
    {
      field: "recipient.tin",
      text: copy === OWN_COPY ? maskTin(employee.tin) : employee.tin,
      left: true,
    },
  );
  drawPair(ctx, sheet, xPos, yPos + 142, 18, [
    ["7 Social security tips", "box7"],
    ["8 Allocated tips", "box8"],
  ]);
  drawPair(ctx, sheet, xPos, yPos + 160, 18, [[""], ["10 Dependent care benefits", "box10"]]);
  drawBox(ctx, xPos, yPos + 160, HALF, 18, { fill: GREY, borderWidth: 0.4 });
  drawCodes(ctx, sheet, xPos, yPos + 178);
  drawAddress(
    ctx,
    { ...block, yPos: yPos + 252, label: "e/f Employee's name, address and ZIP code" },
    employee,
    "recipient",
  );
  drawStateRow(ctx, sheet, STATE_COLUMNS, xPos, yPos + 298);
  drawStateRow(ctx, sheet, LOCAL_COLUMNS, xPos, yPos + 326);
  drawTitle(ctx, xPos, yPos + 354, copy, taxYear, sheet.boxes.corrected);
}

export const w2FourUp: DrawLayout<PrintedW2> = (ctx, w2, parties, taxYear) => {
  const people = w2People(w2, parties);
  w2Sheets(w2, ROOM).forEach((sheet, index) => {
    if (index > 0) ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
    COPIES.forEach((copy, place) => {
      const corner: [number, number] = [18 + (place % 2) * 298, 14 + Math.floor(place / 2) * 386];
      drawCopy(ctx, sheet, people, corner, taxYear, copy);
    });
  });
};
