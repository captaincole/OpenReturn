/*
 * Form W-2, Wage and Tax Statement, Copy B for Employee's Federal Tax Return.
 * Box numbers, labels and grid follow the official IRS Form W-2 (2025):
 * https://www.irs.gov/pub/irs-pdf/fw2.pdf
 * Adapted from tests/scenarios/marcus/generate-docs.ts to print any W2FactValue.
 * Payroll providers' own layouts are in formW2FourUp.ts and formW2Stacked.ts.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { W2FactValue } from "../../../src/facts/index.js";
import {
  PAGE_H,
  PAGE_W,
  SHADE,
  drawBox,
  drawLine,
  drawText,
  drawTextRight,
  fmtMoney,
  type Ctx,
} from "./draw.js";
import type { DocumentParties, DrawLayout } from "./layout.js";
import {
  ombOfW2,
  w2People,
  w2Sheets,
  type Entry,
  type Person,
  type PrintedW2,
  type W2Sheet,
} from "./printedW2.js";
import { drawFitted, drawParts, moneyOrBlank } from "./printing.js";

export interface FormW2Options {
  taxYear?: number;
  employerStateId?: string;
}

const X0 = 40;
const X_LEFT_END = 290;
const X_PAIR_MID = 410;
const X_BOX12 = 484;
const X_END = 572;
const Y_TOP = 80;
const ROW = 24;

/* What one page holds. The rest goes on a second Form W-2, as the IRS instructions say. */
const ROOM = { box12: 4, box14: 4, states: 2 };

function labeledBox(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  width: number,
  height: number,
  label: string,
  value?: { field: string; text: string; left?: boolean; size?: number },
  fill?: typeof SHADE,
) {
  drawBox(ctx, xPos, yPos, width, height, { fill });
  drawText(ctx, label, xPos + 2, yPos + 2, { size: 6, bold: true });
  if (!value?.text) return;
  const { field, text, left = false, size = 10 } = value;
  drawFitted(ctx, text, xPos + 4, yPos + height - 4 - size, width - 8, {
    size,
    field,
    right: !left,
  });
}

function drawCheckbox(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  checked: boolean | undefined,
  field: string,
) {
  drawBox(ctx, xPos, yPos, 8, 8, { borderWidth: 0.4 });
  if (checked === true) {
    drawText(ctx, "X", xPos + 1.5, yPos + 0.5, { size: 7, bold: true, field });
  }
}

function drawBox12Slot(ctx: Ctx, yPos: number, label: string, entry: Entry | undefined) {
  labeledBox(ctx, X_BOX12, yPos, X_END - X_BOX12, ROW, label);
  if (entry) {
    drawText(ctx, entry.name, X_BOX12 + 10, yPos + 10, {
      size: 9.5,
      bold: true,
      field: entry.nameField,
    });
    drawTextRight(ctx, fmtMoney(entry.amount), X_END - 4, yPos + 10, {
      size: 9.5,
      field: entry.amountField,
    });
  }
  drawLine(ctx, X_BOX12 + 24, yPos + 12, X_BOX12 + 24, yPos + 24);
}

/* Boxes a to c and 1 to 10. */
function drawWages(
  ctx: Ctx,
  { boxes }: W2Sheet,
  { employer, employee }: ReturnType<typeof w2People>,
  taxYear: number,
) {
  const width = X_LEFT_END - X0;
  labeledBox(
    ctx,
    X0,
    Y_TOP,
    width,
    32,
    "a  Employee's social security number",
    { field: "recipient.tin", text: employee.tin, left: true, size: 11 },
    SHADE,
  );
  drawBox(ctx, X_LEFT_END, Y_TOP, X_END - X_LEFT_END, 32, { fill: SHADE });
  drawText(ctx, ombOfW2(taxYear), X_LEFT_END + 4, 82, { size: 6, bold: true });
  drawText(ctx, "Safe, accurate,", X_LEFT_END + 4, 92, { size: 7 });
  drawText(ctx, "FAST! Use", X_LEFT_END + 4, 102, { size: 7 });
  drawTextRight(ctx, "IRS e-file", X_END - 4, 92, { size: 9, bold: true });
  drawTextRight(ctx, "www.irs.gov/efile", X_END - 4, 104, { size: 6 });

  const pair = (
    row: number,
    left: [string, keyof W2FactValue],
    right: [string, keyof W2FactValue],
  ) =>
    [left, right].forEach(([label, box], column) => {
      const xPos = column === 0 ? X_LEFT_END : X_PAIR_MID;
      const xEnd = column === 0 ? X_PAIR_MID : X_END;
      const text = moneyOrBlank(boxes[box] as number | undefined);
      labeledBox(ctx, xPos, 112 + row * ROW, xEnd - xPos, ROW, label, { field: box, text });
    });
  labeledBox(ctx, X0, 112, width, ROW, "b  Employer identification number (EIN)", {
    field: "issuer.tin",
    text: employer.tin,
    left: true,
  });
  pair(
    0,
    ["1  Wages, tips, other compensation", "box1"],
    ["2  Federal income tax withheld", "box2"],
  );
  labeledBox(ctx, X0, 136, width, 72, "c  Employer's name, address, and ZIP code");
  drawEmployer(ctx, employer, width);
  pair(1, ["3  Social security wages", "box3"], ["4  Social security tax withheld", "box4"]);
  pair(2, ["5  Medicare wages and tips", "box5"], ["6  Medicare tax withheld", "box6"]);
  pair(3, ["7  Social security tips", "box7"], ["8  Allocated tips", "box8"]);
  labeledBox(ctx, X0, 208, width, ROW, "d  Control number", {
    field: "controlNumber",
    text: boxes.controlNumber ?? "",
    left: true,
  });
  labeledBox(ctx, X_LEFT_END, 208, X_PAIR_MID - X_LEFT_END, ROW, "9");
  labeledBox(ctx, X_PAIR_MID, 208, X_END - X_PAIR_MID, ROW, "10  Dependent care benefits", {
    field: "box10",
    text: moneyOrBlank(boxes.box10),
  });
}

function drawEmployer(ctx: Ctx, employer: Person, width: number) {
  const yStreet = drawFitted(ctx, employer.name, X0 + 4, 148, width - 8, {
    size: 9,
    maxLines: 3,
    field: "issuer.name",
  });
  if (employer.street)
    drawFitted(ctx, employer.street, X0 + 4, yStreet, width - 8, {
      size: 9,
      field: "issuer.street",
    });
  if (employer.cityStateZip)
    drawText(ctx, employer.cityStateZip, X0 + 4, yStreet + 11, {
      size: 9,
      field: "issuer.cityStateZip",
    });
}

/* Boxes e and f: the name in the form's three parts when the fact holds them. */
function drawEmployee(ctx: Ctx, w2: PrintedW2, employee: Person) {
  const width = X_LEFT_END - X0;
  drawBox(ctx, X0, 232, width, ROW);
  drawText(ctx, "e  Employee's first name and initial", X0 + 2, 234, { size: 6, bold: true });
  drawText(ctx, "Last name", X0 + 130, 234, { size: 6, bold: true });
  drawText(ctx, "Suff.", X_LEFT_END - 26, 234, { size: 6, bold: true });
  const { firstName, middleInitial, lastName, suffix } = w2.employee ?? { firstName: undefined };
  const field = "recipient.name";
  if (firstName === undefined) {
    drawFitted(ctx, employee.name, X0 + 4, 242, width - 8, { size: 10, field });
    return;
  }
  const first = [firstName, middleInitial].filter(Boolean).join(" ");
  drawFitted(ctx, first, X0 + 4, 242, 122, { size: 10, field });
  drawFitted(ctx, lastName ?? "", X0 + 130, 242, 92, { size: 10, field });
  if (suffix) drawText(ctx, suffix, X_LEFT_END - 24, 242, { size: 10, field });
}

/* Boxes 11 to 14, with the employee's address beside them. */
function drawCodes(ctx: Ctx, sheet: W2Sheet, employee: Person) {
  const width = X_LEFT_END - X0;
  const { boxes, box12, box14 } = sheet;
  labeledBox(ctx, X_LEFT_END, 232, X_BOX12 - X_LEFT_END, ROW, "11  Nonqualified plans", {
    field: "box11",
    text: moneyOrBlank(boxes.box11),
  });
  drawBox12Slot(ctx, 232, "12a See instr. for box 12", box12[0]);

  labeledBox(ctx, X0, 256, width, ROW, "f  Employee's address and ZIP code", {
    field: "recipient.street",
    text: employee.street,
    left: true,
  });
  drawBox(ctx, X_LEFT_END, 256, X_BOX12 - X_LEFT_END, ROW);
  drawText(ctx, "13", X_LEFT_END + 2, 258, { size: 6, bold: true });
  const checks = [
    [18, "statutoryEmployee", "Statutory", "employee"],
    [62, "retirementPlan", "Retirement", "plan"],
    [122, "thirdPartySickPay", "Third-party", "sick pay"],
  ] as const;
  for (const [xOffset, key, line1, line2] of checks) {
    const xPos = X_LEFT_END + xOffset;
    drawCheckbox(ctx, xPos, 268, boxes.box13?.[key], `box13.${key}`);
    drawText(ctx, line1, xPos + 10, 264, { size: 6 });
    drawText(ctx, line2, xPos + 10, 272, { size: 6 });
  }
  drawBox12Slot(ctx, 256, "12b", box12[1]);

  drawBox(ctx, X0, 280, width, ROW);
  drawText(ctx, employee.cityStateZip, X0 + 4, 290, { size: 10, field: "recipient.cityStateZip" });
  labeledBox(ctx, X_LEFT_END, 280, X_BOX12 - X_LEFT_END, 48, "14  Other");
  const [size, step] = box14.length > 3 ? [7.5, 8.75] : [9, 11];
  box14.forEach(({ name, nameField, amount, amountField }, index) => {
    const parts = [
      { text: name, field: nameField },
      { text: " " },
      { text: fmtMoney(amount), field: amountField },
    ];
    drawParts(ctx, parts, X_LEFT_END + 4, 292 + index * step, { size });
  });
  drawBox12Slot(ctx, 280, "12c", box12[2]);
  drawBox(ctx, X0, 304, width, ROW);
  drawBox12Slot(ctx, 304, "12d", box12[3]);
}

const STATE_COLUMNS = [
  { x: 0, w: 40, box: "box15", label: "15  State" },
  { x: 40, w: 100, box: "employerStateId", label: "Employer's state ID number" },
  { x: 140, w: 90, box: "box16", label: "16  State wages, tips, etc." },
  { x: 230, w: 80, box: "box17", label: "17  State income tax" },
  { x: 310, w: 72, box: "box18", label: "18 Local wages, etc." },
  { x: 382, w: 68, box: "box19", label: "19 Local income tax" },
  { x: 450, w: 82, box: "box20", label: "20  Locality name" },
] as const;

function drawStates(ctx: Ctx, { states }: W2Sheet) {
  const valueOf = (row: number, box: (typeof STATE_COLUMNS)[number]["box"]) => {
    const line = states[row];
    const value = line?.[box];
    const isMoney = typeof value === "number";
    return {
      field: `${line?.path}${box}`,
      text: isMoney ? fmtMoney(value) : (value ?? ""),
      left: !isMoney,
    };
  };
  for (const { x, w, box, label } of STATE_COLUMNS)
    labeledBox(ctx, X0 + x, 328, w, 28, label, valueOf(0, box));
  for (const { x, w } of STATE_COLUMNS) drawBox(ctx, X0 + x, 356, w, 22);
  for (const { x, w, box } of STATE_COLUMNS) {
    const { text, field, left } = valueOf(1, box);
    drawFitted(ctx, text, X0 + x + 4, 364, w - 8, { size: 10, field, right: !left });
  }
}

function drawFooter(ctx: Ctx, taxYear: number, corrected: boolean | undefined) {
  drawText(ctx, "Form", X0, 394, { size: 9 });
  drawText(ctx, "W-2", X0 + 24, 388, { size: 16, bold: true });
  drawText(ctx, "Wage and Tax Statement", X0 + 60, 394, { size: 10, bold: true });
  drawText(ctx, String(taxYear), X0 + 200, 386, { size: 16, bold: true });
  drawTextRight(ctx, "Department of the Treasury—Internal Revenue Service", X_END, 396, {
    size: 8,
  });
  drawText(ctx, "Copy B—To Be Filed With Employee's FEDERAL Tax Return.", X0, 410, {
    size: 9,
    bold: true,
  });
  drawText(ctx, "This information is being furnished to the Internal Revenue Service.", X0, 421, {
    size: 8,
  });
  if (corrected === true)
    drawText(ctx, "CORRECTED", X_LEFT_END, 60, { size: 13, bold: true, field: "corrected" });
}

export const w2Irs: DrawLayout<PrintedW2> = (ctx, w2, parties, taxYear) => {
  const people = w2People(w2, parties);
  w2Sheets(w2, ROOM).forEach((sheet, index) => {
    if (index > 0) ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
    drawWages(ctx, sheet, people, taxYear);
    drawEmployee(ctx, w2, people.employee);
    drawCodes(ctx, sheet, people.employee);
    drawStates(ctx, sheet);
    drawFooter(ctx, taxYear, w2.corrected);
  });
};

const blank = { street: "", cityStateZip: "" };
const NO_PARTIES: DocumentParties = {
  issuer: blank,
  recipient: { ...blank, name: "", tin: "" },
};

export async function formW2Pdf(w2: W2FactValue, options: FormW2Options = {}): Promise<Uint8Array> {
  const { taxYear = 2025, employerStateId } = options;
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  w2Irs({ page, reg, bold, italic }, { ...w2, employerStateId }, NO_PARTIES, taxYear);
  return await doc.save();
}
