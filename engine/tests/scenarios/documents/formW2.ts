/*
 * Form W-2, Wage and Tax Statement, Copy B for Employee's Federal Tax Return.
 * Box numbers, labels and grid follow the official IRS Form W-2 (2025):
 * https://www.irs.gov/pub/irs-pdf/fw2.pdf
 * Adapted from tests/scenarios/marcus/generate-docs.ts to print any W2FactValue.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { W2Address, W2FactValue } from "../../../src/facts/index.js";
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

export interface FormW2Options {
  taxYear?: number;
  employerStateId?: string;
}

const X0 = 40;
const X_LEFT_END = 290;
const X_PAIR_MID = 410;
const X_BOX12 = 484;
const X_END = 572;

const money = (amount: number | undefined): string =>
  amount === undefined ? "" : fmtMoney(amount);

const cityStateZip = (address: W2Address | undefined): string =>
  address ? `${address.city}, ${address.state} ${address.zip}` : "";

function labeledBox(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  width: number,
  height: number,
  label: string,
  value?: string,
  opts: {
    fill?: typeof SHADE;
    valueAlign?: "left" | "right";
    valueSize?: number;
    multilineValue?: string[];
  } = {},
) {
  const { fill, valueAlign = "right", valueSize = 10, multilineValue } = opts;
  drawBox(ctx, xPos, yPos, width, height, { fill });
  drawText(ctx, label, xPos + 2, yPos + 2, { size: 6, bold: true });
  if (multilineValue) {
    multilineValue.forEach((line, index) => {
      drawText(ctx, line, xPos + 4, yPos + 12 + index * 11, { size: 9 });
    });
  } else if (value) {
    const valueY = yPos + height - 4 - valueSize;
    if (valueAlign === "right") {
      drawTextRight(ctx, value, xPos + width - 4, valueY, { size: valueSize });
    } else {
      drawText(ctx, value, xPos + 4, valueY, { size: valueSize });
    }
  }
}

function drawCheckbox(ctx: Ctx, xPos: number, yPos: number, checked: boolean | undefined) {
  drawBox(ctx, xPos, yPos, 8, 8, { borderWidth: 0.4 });
  if (checked === true) {
    drawText(ctx, "X", xPos + 1.5, yPos + 0.5, { size: 7, bold: true });
  }
}

function drawBox12Slot(
  ctx: Ctx,
  yPos: number,
  label: string,
  entry: { code: string; amount: number } | undefined,
) {
  labeledBox(ctx, X_BOX12, yPos, X_END - X_BOX12, 24, label, "");
  if (entry) {
    drawText(ctx, entry.code, X_BOX12 + 10, yPos + 10, { size: 9.5, bold: true });
    drawTextRight(ctx, fmtMoney(entry.amount), X_END - 4, yPos + 10, { size: 9.5 });
  }
  drawLine(ctx, X_BOX12 + 24, yPos + 12, X_BOX12 + 24, yPos + 24);
}

export async function formW2Pdf(w2: W2FactValue, options: FormW2Options = {}): Promise<Uint8Array> {
  const taxYear = options.taxYear ?? 2025;
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  const ctx: Ctx = { page, reg, bold, italic };

  const employee = w2.employee;
  const employerLines = [
    w2.employerName,
    ...(w2.employerAddress ? [w2.employerAddress.line1, cityStateZip(w2.employerAddress)] : []),
  ];

  // Top shaded row: Box a (SSN) + OMB header
  labeledBox(
    ctx,
    X0,
    80,
    X_LEFT_END - X0,
    32,
    "a  Employee's social security number",
    employee?.ssn ?? "",
    {
      fill: SHADE,
      valueAlign: "left",
      valueSize: 11,
    },
  );
  drawBox(ctx, X_LEFT_END, 80, X_END - X_LEFT_END, 32, { fill: SHADE });
  drawText(ctx, "OMB No. 1545-0008", X_LEFT_END + 4, 82, { size: 6, bold: true });
  drawText(ctx, "Safe, accurate,", X_LEFT_END + 4, 92, { size: 7 });
  drawText(ctx, "FAST! Use", X_LEFT_END + 4, 102, { size: 7 });
  drawTextRight(ctx, "IRS e-file", X_END - 4, 92, { size: 9, bold: true });
  drawTextRight(ctx, "www.irs.gov/efile", X_END - 4, 104, { size: 6 });

  let yPos = 112;
  labeledBox(
    ctx,
    X0,
    yPos,
    X_LEFT_END - X0,
    24,
    "b  Employer identification number (EIN)",
    w2.employerEin,
    {
      valueAlign: "left",
      valueSize: 10,
    },
  );
  labeledBox(
    ctx,
    X_LEFT_END,
    yPos,
    X_PAIR_MID - X_LEFT_END,
    24,
    "1  Wages, tips, other compensation",
    money(w2.box1),
  );
  labeledBox(
    ctx,
    X_PAIR_MID,
    yPos,
    X_END - X_PAIR_MID,
    24,
    "2  Federal income tax withheld",
    money(w2.box2),
  );

  yPos += 24;
  labeledBox(
    ctx,
    X0,
    yPos,
    X_LEFT_END - X0,
    72,
    "c  Employer's name, address, and ZIP code",
    undefined,
    {
      multilineValue: employerLines,
    },
  );
  labeledBox(
    ctx,
    X_LEFT_END,
    yPos,
    X_PAIR_MID - X_LEFT_END,
    24,
    "3  Social security wages",
    money(w2.box3),
  );
  labeledBox(
    ctx,
    X_PAIR_MID,
    yPos,
    X_END - X_PAIR_MID,
    24,
    "4  Social security tax withheld",
    money(w2.box4),
  );

  yPos += 24;
  labeledBox(
    ctx,
    X_LEFT_END,
    yPos,
    X_PAIR_MID - X_LEFT_END,
    24,
    "5  Medicare wages and tips",
    money(w2.box5),
  );
  labeledBox(
    ctx,
    X_PAIR_MID,
    yPos,
    X_END - X_PAIR_MID,
    24,
    "6  Medicare tax withheld",
    money(w2.box6),
  );

  yPos += 24;
  labeledBox(
    ctx,
    X_LEFT_END,
    yPos,
    X_PAIR_MID - X_LEFT_END,
    24,
    "7  Social security tips",
    money(w2.box7),
  );
  labeledBox(ctx, X_PAIR_MID, yPos, X_END - X_PAIR_MID, 24, "8  Allocated tips", money(w2.box8));

  yPos += 24;
  labeledBox(ctx, X0, yPos, X_LEFT_END - X0, 24, "d  Control number", "");
  labeledBox(ctx, X_LEFT_END, yPos, X_PAIR_MID - X_LEFT_END, 24, "9", "");
  labeledBox(
    ctx,
    X_PAIR_MID,
    yPos,
    X_END - X_PAIR_MID,
    24,
    "10  Dependent care benefits",
    money(w2.box10),
  );

  yPos += 24;
  drawBox(ctx, X0, yPos, X_LEFT_END - X0, 24);
  drawText(ctx, "e  Employee's first name and initial", X0 + 2, yPos + 2, { size: 6, bold: true });
  drawText(ctx, "Last name", X0 + 130, yPos + 2, { size: 6, bold: true });
  drawText(ctx, "Suff.", X_LEFT_END - 26, yPos + 2, { size: 6, bold: true });
  const firstWithInit = employee
    ? [employee.firstName, employee.middleInitial].filter(Boolean).join(" ")
    : "";
  drawText(ctx, firstWithInit, X0 + 4, yPos + 10, { size: 10 });
  drawText(ctx, employee?.lastName ?? "", X0 + 130, yPos + 10, { size: 10 });
  if (employee?.suffix) drawText(ctx, employee.suffix, X_LEFT_END - 24, yPos + 10, { size: 10 });
  labeledBox(
    ctx,
    X_LEFT_END,
    yPos,
    X_BOX12 - X_LEFT_END,
    24,
    "11  Nonqualified plans",
    money(w2.box11),
  );
  drawBox12Slot(ctx, yPos, "12a See instr. for box 12", w2.box12?.[0]);

  yPos += 24;
  labeledBox(
    ctx,
    X0,
    yPos,
    X_LEFT_END - X0,
    24,
    "f  Employee's address and ZIP code",
    employee?.address?.line1 ?? "",
    { valueAlign: "left", valueSize: 10 },
  );
  drawBox(ctx, X_LEFT_END, yPos, X_BOX12 - X_LEFT_END, 24);
  drawText(ctx, "13", X_LEFT_END + 2, yPos + 2, { size: 6, bold: true });
  drawCheckbox(ctx, X_LEFT_END + 18, yPos + 12, w2.box13?.statutoryEmployee);
  drawText(ctx, "Statutory", X_LEFT_END + 28, yPos + 8, { size: 6 });
  drawText(ctx, "employee", X_LEFT_END + 28, yPos + 16, { size: 6 });
  drawCheckbox(ctx, X_LEFT_END + 62, yPos + 12, w2.box13?.retirementPlan);
  drawText(ctx, "Retirement", X_LEFT_END + 72, yPos + 8, { size: 6 });
  drawText(ctx, "plan", X_LEFT_END + 72, yPos + 16, { size: 6 });
  drawCheckbox(ctx, X_LEFT_END + 122, yPos + 12, w2.box13?.thirdPartySickPay);
  drawText(ctx, "Third-party", X_LEFT_END + 132, yPos + 8, { size: 6 });
  drawText(ctx, "sick pay", X_LEFT_END + 132, yPos + 16, { size: 6 });
  drawBox12Slot(ctx, yPos, "12b", w2.box12?.[1]);

  yPos += 24;
  drawBox(ctx, X0, yPos, X_LEFT_END - X0, 24);
  drawText(ctx, cityStateZip(employee?.address), X0 + 4, yPos + 10, { size: 10 });
  const box14Lines = (w2.box14 ?? []).map((entry) => `${entry.label} ${fmtMoney(entry.amount)}`);
  labeledBox(ctx, X_LEFT_END, yPos, X_BOX12 - X_LEFT_END, 48, "14  Other", undefined, {
    multilineValue: box14Lines.length > 0 ? box14Lines : undefined,
  });
  drawBox12Slot(ctx, yPos, "12c", w2.box12?.[2]);

  yPos += 24;
  drawBox(ctx, X0, yPos, X_LEFT_END - X0, 24);
  drawBox12Slot(ctx, yPos, "12d", w2.box12?.[3]);

  yPos += 24;
  const stateCols: Array<{
    x: number;
    w: number;
    label: string;
    value: string;
    valueAlign?: "left" | "right";
  }> = [
    { x: X0, w: 40, label: "15  State", value: w2.box15 ?? "" },
    {
      x: X0 + 40,
      w: 100,
      label: "Employer's state ID number",
      value: options.employerStateId ?? "",
    },
    {
      x: X0 + 140,
      w: 90,
      label: "16  State wages, tips, etc.",
      value: money(w2.box16),
      valueAlign: "right",
    },
    {
      x: X0 + 230,
      w: 80,
      label: "17  State income tax",
      value: money(w2.box17),
      valueAlign: "right",
    },
    { x: X0 + 310, w: 72, label: "18 Local wages, etc.", value: "", valueAlign: "right" },
    {
      x: X0 + 382,
      w: 68,
      label: "19 Local income tax",
      value: money(w2.box19),
      valueAlign: "right",
    },
    { x: X0 + 450, w: 82, label: "20  Locality name", value: w2.box20 ?? "" },
  ];
  for (const col of stateCols) {
    labeledBox(ctx, col.x, yPos, col.w, 28, col.label, col.value, {
      valueAlign: col.valueAlign ?? "left",
    });
  }
  yPos += 28;
  for (const col of stateCols) drawBox(ctx, col.x, yPos, col.w, 22);

  yPos += 32;
  drawText(ctx, "Form", X0, yPos + 6, { size: 9 });
  drawText(ctx, "W-2", X0 + 24, yPos, { size: 16, bold: true });
  drawText(ctx, "Wage and Tax Statement", X0 + 60, yPos + 6, { size: 10, bold: true });
  drawText(ctx, String(taxYear), X0 + 200, yPos - 2, { size: 16, bold: true });
  drawTextRight(ctx, "Department of the Treasury—Internal Revenue Service", X_END, yPos + 8, {
    size: 8,
  });
  yPos += 22;
  drawText(ctx, "Copy B—To Be Filed With Employee's FEDERAL Tax Return.", X0, yPos, {
    size: 9,
    bold: true,
  });
  yPos += 11;
  drawText(ctx, "This information is being furnished to the Internal Revenue Service.", X0, yPos, {
    size: 8,
  });

  return await doc.save();
}
