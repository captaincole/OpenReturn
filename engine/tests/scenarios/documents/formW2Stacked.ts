/*
 * A payroll provider's W-2: a summary that leads from gross pay to the boxes,
 * then two copies of the form, one under the other. Values are in Courier.
 * The samples it was compared with are in README.md.
 */

import { PAGE_H, PAGE_W, SHADE, drawBox, drawLine, drawText, fmtMoney, type Ctx } from "./draw.js";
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
import { drawFitted, drawParts, maskTin, moneyOrBlank, withTypeface } from "./printing.js";
import { earningsRows, summaryColumns } from "./w2EarningsSummary.js";

/* An employee's copy may show more than four codes in box 12 (Pub. 1141, section 2.3.15). */
const ROOM = { box12: 8, box14: 6, states: 3 };

const X0 = 36;
const X_WAGES = 296;
const X_RIGHT = 436;
const X_END = 576;
const ROW = 24;

const COPIES = [
  "Copy B - To Be Filed With Employee's FEDERAL Tax Return",
  "Copy 2 - To Be Filed With Employee's State, City, or Local Income Tax Return",
];

type People = { employer: Person; employee: Person };
/* The page with its labels, and the same page with typewriter values. */
interface Pens {
  label: Ctx;
  value: Ctx;
}

function drawCell(
  { label: ctx, value: typed }: Pens,
  [xPos, yPos, xEnd, height]: [xPos: number, yPos: number, xEnd: number, height: number],
  label: string,
  value?: { field: string; text: string; right?: boolean },
) {
  drawBox(ctx, xPos, yPos, xEnd - xPos, height, { borderWidth: 0.6 });
  drawText(ctx, label, xPos + 3, yPos + 2, { size: 5.5 });
  if (value)
    drawFitted(typed, value.text, xPos + 5, yPos + height - 12, xEnd - xPos - 10, {
      size: 9.5,
      ...value,
    });
}

function drawAddress(
  pens: Pens,
  yPos: number,
  label: string,
  person: Person,
  party: "issuer" | "recipient",
) {
  drawCell(pens, [X0, yPos, X_WAGES, 2 * ROW], label);
  const line = (text: string, yLine: number, field: string, maxLines = 1) =>
    drawFitted(pens.value, text, X0 + 5, yLine, X_WAGES - X0 - 10, {
      size: 8.5,
      maxLines,
      lineGap: 1,
      field: `${party}.${field}`,
    });
  const yStreet = line(person.name, yPos + 9, "name", 2);
  const yCity = line(person.street, yStreet, "street");
  line(person.cityStateZip, yCity, "cityStateZip");
}

function drawWages(pens: Pens, { boxes }: W2Sheet, { employer, employee }: People, yPos: number) {
  drawCell(pens, [X0, yPos, 112, ROW], "a  Employee's SSN", {
    field: "recipient.tin",
    text: employee.tin,
  });
  drawCell(pens, [112, yPos, 184, ROW], "b  Employer's EIN", {
    field: "issuer.tin",
    text: employer.tin,
  });
  drawCell(pens, [184, yPos, X_WAGES, ROW], "d  Control number", {
    field: "controlNumber",
    text: boxes.controlNumber ?? "",
  });
  drawAddress(pens, yPos + ROW, "c  Employer's name, address, and ZIP code", employer, "issuer");
  drawAddress(
    pens,
    yPos + 3 * ROW,
    "e, f  Employee's name, address, and ZIP code",
    employee,
    "recipient",
  );
  const rows = [
    ["1  Wages, tips, other compensation", "box1", "2  Federal income tax withheld", "box2"],
    ["3  Social security wages", "box3", "4  Social security tax withheld", "box4"],
    ["5  Medicare wages and tips", "box5", "6  Medicare tax withheld", "box6"],
    ["7  Social security tips", "box7", "8  Allocated tips", "box8"],
    ["10  Dependent care benefits", "box10", "11  Nonqualified plans", "box11"],
  ] as const;
  rows.forEach(([leftLabel, left, rightLabel, right], index) => {
    const yRow = yPos + index * ROW;
    drawCell(pens, [X_WAGES, yRow, X_RIGHT, ROW], leftLabel, {
      field: left,
      text: moneyOrBlank(boxes[left]),
      right: true,
    });
    drawCell(pens, [X_RIGHT, yRow, X_END, ROW], rightLabel, {
      field: right,
      text: moneyOrBlank(boxes[right]),
      right: true,
    });
  });
}

/* Boxes 12, 13 and 14, side by side. */
function drawCodes(pens: Pens, { boxes, box12, box14 }: W2Sheet, yPos: number) {
  const { label: ctx, value: typed } = pens;
  const height = 58;
  const xBox14 = 390;
  drawCell(pens, [X0, yPos, X_WAGES, height], "12  See instructions for box 12");
  box12.forEach((entry, index) => {
    const xSlot = X0 + 4 + Math.floor(index / 4) * 128;
    const yLine = yPos + 10 + (index % 4) * 11.5;
    if (index < 4) drawText(ctx, `12${"abcd"[index]}`, xSlot, yLine + 1.5, { size: 6 });
    drawText(typed, entry.name, xSlot + 18, yLine, { size: 8.5, field: entry.nameField });
    drawFitted(typed, fmtMoney(entry.amount), xSlot + 34, yLine, 86, {
      size: 8.5,
      right: true,
      field: entry.amountField,
    });
  });
  drawCell(pens, [X_WAGES, yPos, xBox14, height], "13");
  BOX_13.forEach(([key, label], index) => {
    const yLine = yPos + 12 + index * 14;
    drawBox(ctx, X_WAGES + 5, yLine, 8, 8, { borderWidth: 0.6 });
    drawText(ctx, label, X_WAGES + 17, yLine + 1, { size: 6 });
    if (boxes.box13?.[key] === true)
      drawText(typed, "X", X_WAGES + 6.6, yLine + 0.2, { size: 8, field: `box13.${key}` });
  });
  drawCell(pens, [xBox14, yPos, X_END, height], "14  Other");
  box14.forEach((entry, index) => {
    const yLine = yPos + 8.5 + index * 7.8;
    drawFitted(typed, entry.name, xBox14 + 5, yLine, 104, { size: 7.5, field: entry.nameField });
    drawFitted(typed, fmtMoney(entry.amount), xBox14 + 113, yLine, 68, {
      size: 7.5,
      right: true,
      field: entry.amountField,
    });
  });
}

const STATE_COLUMNS = [
  [X0, 62, "box15", "15  State"],
  [62, 156, "employerStateId", "Employer's state ID number"],
  [156, 246, "box16", "16  State wages, tips, etc."],
  [246, 330, "box17", "17  State income tax"],
  [330, 420, "box18", "18  Local wages, tips, etc."],
  [420, 498, "box19", "19  Local income tax"],
  [498, X_END, "box20", "20  Locality name"],
] as const;

function drawStates(pens: Pens, { states }: W2Sheet, yPos: number) {
  for (const [xPos, xEnd, box, label] of STATE_COLUMNS) {
    drawCell(pens, [xPos, yPos, xEnd, 40], label);
    states.forEach((state, index) => {
      const value = state[box];
      const isMoney = typeof value === "number";
      const text = isMoney ? fmtMoney(value) : (value ?? "");
      drawFitted(pens.value, text, xPos + 4, yPos + 9 + index * 10, xEnd - xPos - 8, {
        size: 8.5,
        right: isMoney,
        field: `${state.path}${box}`,
      });
    });
  }
}

function drawCopy(
  pens: Pens,
  sheet: W2Sheet,
  people: People,
  yPos: number,
  copy: string,
  taxYear: number,
) {
  const { label: ctx } = pens;
  drawBox(ctx, X0, yPos, X_END - X0, 16, { fill: SHADE, borderWidth: 0.6 });
  drawText(ctx, `W-2  ${taxYear}`, X0 + 4, yPos + 2.5, { size: 11, bold: true });
  drawText(ctx, "Wage and Tax Statement", X0 + 64, yPos + 2.5, { size: 6, bold: true });
  drawText(ctx, ombOfW2(taxYear), X0 + 64, yPos + 9.5, { size: 5 });
  drawText(ctx, copy, X0 + 144, yPos + 5, { size: 6.5, bold: true });
  drawText(ctx, "Department of the Treasury - Internal Revenue Service", 440, yPos + 9, {
    size: 5,
  });
  if (sheet.boxes.corrected === true)
    drawText(ctx, "CORRECTED", 440, yPos + 1.5, { size: 7, bold: true, field: "corrected" });
  drawWages(pens, sheet, people, yPos + 16);
  drawCodes(pens, sheet, yPos + 136);
  drawStates(pens, sheet, yPos + 194);
}

function drawSummaryTitle(ctx: Ctx, employee: Person, taxYear: number) {
  drawText(ctx, `${taxYear} W-2 and Earnings Summary`, X0, 22, { size: 14, bold: true });
  drawFitted(ctx, employee.name, 330, 22, X_END - 330, {
    size: 9,
    bold: true,
    right: true,
    field: "recipient.name",
  });
  const masked = maskTin(employee.tin);
  drawText(ctx, "Social security number", 452, 33, { size: 7.5 });
  drawFitted(ctx, masked, 530, 33, X_END - 530, { size: 7.5, right: true, field: "recipient.tin" });
  drawText(ctx, "Your gross pay was adjusted as follows to produce your Form W-2.", X0, 44, {
    size: 8,
  });
}

/* From gross pay to the boxes. Returns the y below the last row. */
function drawSummary(ctx: Ctx, w2: PrintedW2, taxYear: number): number {
  const columns = summaryColumns(w2);
  const rows = earningsRows(w2, taxYear);
  const width = Math.min(76, 350 / columns.length);
  const xEnd = (index: number) => X_END - (columns.length - 1 - index) * width;
  columns.forEach(({ box, state }, index) => {
    const title = { box1: "Wages", box3: "Social Security", box5: "Medicare", box16: "State" }[box];
    const right = { size: 7, bold: true, right: true };
    drawFitted(ctx, state ? `${state} wages` : title, xEnd(index) - width, 58, width - 2, right);
    drawFitted(ctx, `Box ${box.slice(3)} of W-2`, xEnd(index) - width, 66, width - 2, right);
  });
  drawLine(ctx, X0, 76, X_END, 76, { thickness: 1 });

  const step = Math.min(12, 150 / (rows.length + 1));
  rows.forEach(({ label, labelField, cells, field }, index) => {
    const yPos = 80 + index * step;
    const [word, ...rest] = label.split(" ");
    if (labelField)
      drawParts(
        ctx,
        [{ text: `${word} ` }, { text: rest.join(" "), field: labelField }],
        X0,
        yPos,
        {
          size: 8,
        },
      );
    else drawText(ctx, label, X0, yPos, { size: 8 });
    cells.forEach((amount, column) => {
      const text = amount === undefined ? "N/A" : fmtMoney(amount);
      const recorded = amount === undefined ? undefined : field;
      drawFitted(ctx, text, xEnd(column) - width, yPos, width - 2, {
        size: 8,
        right: true,
        field: recorded,
      });
    });
  });
  const yTotal = 80 + rows.length * step + 1;
  drawLine(ctx, X0, yTotal - 1.5, X_END, yTotal - 1.5);
  drawText(ctx, "Reported W-2 wages", X0, yTotal + 1, { size: 8.5, bold: true });
  columns.forEach(({ field, amount }, index) =>
    drawFitted(ctx, fmtMoney(amount), xEnd(index) - width, yTotal + 1, width - 2, {
      size: 8.5,
      bold: true,
      right: true,
      field,
    }),
  );
  return yTotal + 12;
}

/* One line with the taxes withheld, each with its box. */
function drawTaxes(ctx: Ctx, w2: PrintedW2, yPos: number) {
  const taxes: Array<[label: string, field: string, amount: number | undefined]> = [
    ["Federal income tax, Box 2", "box2", w2.box2],
    ["Social Security tax, Box 4", "box4", w2.box4],
    ["Medicare tax, Box 6", "box6", w2.box6],
  ];
  for (const { box15, box17, path } of w2Sheets(w2, ROOM).flatMap(({ states }) => states))
    if (box17 !== undefined) taxes.push([`${box15} income tax, Box 17`, `${path}box17`, box17]);
  drawBox(ctx, X0, yPos, X_END - X0, 22, { fill: SHADE, borderWidth: 0 });
  drawText(ctx, "Taxes withheld", X0 + 4, yPos + 7, { size: 7.5, bold: true });
  const width = Math.min(110, 474 / taxes.length);
  taxes.forEach(([label, field, amount], index) => {
    const xPos = X0 + 66 + index * width;
    drawFitted(ctx, label, xPos, yPos + 3, width - 4, { size: 6 });
    drawText(ctx, moneyOrBlank(amount), xPos, yPos + 10.5, { size: 8.5, field });
  });
}

export const w2Stacked: DrawLayout<PrintedW2> = (ctx, w2, parties, taxYear) => {
  const people = w2People(w2, parties);
  const typed = withTypeface(ctx, "Courier");
  w2Sheets(w2, ROOM).forEach((sheet, index) => {
    if (index > 0) ctx.page = typed.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
    const pens = { label: ctx, value: typed };
    if (index === 0) {
      drawSummaryTitle(ctx, people.employee, taxYear);
      drawTaxes(ctx, w2, drawSummary(ctx, w2, taxYear) + 4);
    }
    COPIES.forEach((copy, place) =>
      drawCopy(pens, sheet, people, 278 + place * 246, copy, taxYear),
    );
  });
};
