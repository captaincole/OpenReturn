/*
 * Form 1099-R, Distributions From Pensions, Annuities, Retirement or
 * Profit-Sharing Plans, IRAs, Insurance Contracts, etc., Copy B for Recipient.
 * The box numbers and labels follow the official form (2025):
 * https://www.irs.gov/pub/irs-pdf/f1099r.pdf
 * It prints only the values the fact holds. A custodian's own statement is in
 * custodianStatement.ts.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { RetirementDistributionFactValue } from "../../../src/facts/index.js";
import {
  PAGE_H,
  PAGE_W,
  drawBox,
  drawText,
  drawTextRight,
  drawWrapped,
  fmtMoney,
  type Ctx,
} from "./draw.js";
import type { DocumentParties, DrawLayout } from "./layout.js";
import { drawFitted, drawParts, fitLines } from "./printing.js";

/* One distribution's boxes: the payer is the statement's. */
export type Distribution = Omit<
  RetirementDistributionFactValue,
  "payerName" | "payerTin" | "owner"
>;

/* A 1099-R as printed. A RetirementDistributionFactValue is a PrintedDistribution. */
export interface PrintedDistribution extends RetirementDistributionFactValue {
  corrected?: boolean;
  /* The payer's other distributions of the year, such as one with another code. */
  more?: Distribution[];
}

export interface Form1099RParties {
  payerStreet: string;
  payerCityStateZip: string;
  payerPhone?: string;
  recipientName: string;
  recipientTin: string;
  recipientStreet: string;
  recipientCityStateZip: string;
  accountNumber?: string;
}

/* Column edges, left to right: the parties, two columns of boxes, the form's title. */
const X_LEFT = 36;
const X_BOXES = 290;
const X_SPLIT = 395;
const X_TITLE = 500;
const X_END = 576;

/* Row edges, top to bottom. */
const Y_TOP = 40;
const ROW = 30;
const rowY = (index: number) => Y_TOP + index * ROW;

const LABEL = { size: 6, lineGap: 1 };
const VALUE = { size: 8.5 };

type Payer = Pick<RetirementDistributionFactValue, "payerName" | "payerTin">;

/* One Form 1099-R: its boxes and the path they are recorded under. */
interface Slip {
  form: Distribution;
  path: string;
}

function cell(ctx: Ctx, xPos: number, yPos: number, xEnd: number, yEnd: number, label: string) {
  drawBox(ctx, xPos, yPos, xEnd - xPos, yEnd - yPos);
  drawWrapped(ctx, label, xPos + 3, yPos + 3, xEnd - xPos - 6, LABEL);
}

const moneyText = (amount: number | undefined) =>
  amount === undefined ? "" : `$ ${fmtMoney(amount)}`;

/* A box of one row with its value at the right edge. */
function valueCell(
  ctx: Ctx,
  xPos: number,
  row: number,
  xEnd: number,
  label: string,
  text = "",
  field?: string,
  size = VALUE.size,
) {
  cell(ctx, xPos, rowY(row), xEnd, rowY(row + 1), label);
  drawTextRight(ctx, text, xEnd - 5, rowY(row) + 19, { size, field });
}

/* A checkbox, with an X when checked. */
function checkbox(
  ctx: Ctx,
  xPos: number,
  yPos: number,
  checked: boolean | undefined,
  field?: string,
) {
  drawBox(ctx, xPos, yPos, 8, 8);
  if (checked === true)
    drawText(ctx, "X", xPos + 1.5, yPos + 0.5, { size: 7.5, bold: true, field });
}

/* A percentage as printed, 40 for 40%; blank when the form shows none. */
const percentText = (percent: number | undefined) => (percent === undefined ? "" : String(percent));

function drawPayer(ctx: Ctx, { form, path }: Slip, payer: Payer, parties: DocumentParties) {
  const { issuer, recipient } = parties;
  cell(
    ctx,
    X_LEFT,
    rowY(0),
    X_BOXES,
    rowY(3),
    "PAYER’S name, street address, city or town, state or province, country, ZIP or foreign postal code, and telephone no.",
  );
  const lines: Array<[string, string]> = [
    [payer.payerName, "issuer.name"],
    [issuer.street, "issuer.street"],
    [issuer.cityStateZip, "issuer.cityStateZip"],
  ];
  if (issuer.phone !== undefined) lines.push([issuer.phone, "issuer.phone"]);
  const width = X_BOXES - X_LEFT - 12;
  let yLine = rowY(0) + 20;
  for (const [text, field] of lines) {
    const maxLines = field === "issuer.name" ? 2 : 1;
    const style = { ...VALUE, maxLines, lineGap: 2.5, field };
    yLine = drawFitted(ctx, text, X_LEFT + 6, yLine, width, style);
  }
  if (form.planName !== undefined) {
    const { size } = fitLines(ctx.reg, `Plan name: ${form.planName}`, width, VALUE.size);
    const parts = [{ text: "Plan name: " }, { text: form.planName, field: `${path}planName` }];
    drawParts(ctx, parts, X_LEFT + 6, yLine, { size });
  }
  const xTinSplit = X_LEFT + 127;
  cell(ctx, X_LEFT, rowY(3), xTinSplit, rowY(4), "PAYER’S TIN");
  drawText(ctx, payer.payerTin ?? "", X_LEFT + 6, rowY(3) + 17, { ...VALUE, field: "issuer.tin" });
  cell(ctx, xTinSplit, rowY(3), X_BOXES, rowY(4), "RECIPIENT’S TIN");
  drawText(ctx, recipient.tin, xTinSplit + 6, rowY(3) + 17, { ...VALUE, field: "recipient.tin" });
}

function drawRecipient(ctx: Ctx, { form, path }: Slip, parties: DocumentParties) {
  const { recipient, accountNumber } = parties;
  const rows: Array<[string, string, string]> = [
    ["RECIPIENT’S name", recipient.name, "recipient.name"],
    ["Street address (including apt. no.)", recipient.street, "recipient.street"],
    [
      "City or town, state or province, country, and ZIP or foreign postal code",
      recipient.cityStateZip,
      "recipient.cityStateZip",
    ],
  ];
  rows.forEach(([label, text, field], index) => {
    cell(ctx, X_LEFT, rowY(4 + index), X_BOXES, rowY(5 + index), label);
    const style = { ...VALUE, field };
    drawFitted(ctx, text, X_LEFT + 6, rowY(4 + index) + 17, X_BOXES - X_LEFT - 12, style);
  });
  const xBox11 = X_LEFT + 96;
  const xBox12 = X_LEFT + 180;
  valueCell(
    ctx,
    X_LEFT,
    7,
    xBox11,
    "10 Amount allocable to IRR within 5 years",
    moneyText(form.box10),
    `${path}box10`,
  );
  valueCell(
    ctx,
    xBox11,
    7,
    xBox12,
    "11 1st year of desig. Roth contrib.",
    form.box11 === undefined ? "" : String(form.box11),
    `${path}box11`,
  );
  cell(ctx, xBox12, rowY(7), X_BOXES, rowY(8), "12 FATCA filing requirement");
  checkbox(ctx, X_BOXES - 16, rowY(7) + 19, form.box12, `${path}box12`);
  cell(ctx, X_LEFT, rowY(8), xBox12, rowY(9), "Account number (see instructions)");
  drawText(ctx, accountNumber ?? "", X_LEFT + 6, rowY(8) + 17, {
    ...VALUE,
    field: "accountNumber",
  });
  valueCell(ctx, xBox12, 8, X_BOXES, "13 Date of payment", form.box13 ?? "", `${path}box13`);
}

/* Boxes 1 to 6 and 9b: a label and an amount. */
function drawAmounts(ctx: Ctx, { form, path }: Slip) {
  const amountCell = (
    row: number,
    column: number,
    label: string,
    box: "box1" | "box2a" | "box3" | "box4" | "box5" | "box6" | "box9b",
  ) => {
    const [xPos, xEnd] = column === 0 ? [X_BOXES, X_SPLIT] : [X_SPLIT, X_TITLE];
    valueCell(ctx, xPos, row, xEnd, label, moneyText(form[box]), `${path}${box}`);
  };
  amountCell(0, 0, "1 Gross distribution", "box1");
  amountCell(1, 0, "2a Taxable amount", "box2a");
  amountCell(3, 0, "3 Capital gain (included in box 2a)", "box3");
  amountCell(3, 1, "4 Federal income tax withheld", "box4");
  /* The label takes three lines: a long amount is set smaller to stay beside it. */
  const contributions = moneyText(form.box5);
  valueCell(
    ctx,
    X_BOXES,
    4,
    X_SPLIT,
    "5 Employee contributions/ Designated Roth contributions or insurance premiums",
    contributions,
    `${path}box5`,
    fitLines(ctx.reg, contributions, 42, VALUE.size).size,
  );
  amountCell(4, 1, "6 Net unrealized appreciation in employer’s securities", "box6");
  amountCell(6, 1, "9b Total employee contributions", "box9b");
}

/* Box 2b's two checkboxes, box 7 with its IRA/SEP/SIMPLE box, box 8 with its percentage, box 9a. */
function drawCodesAndChecks(ctx: Ctx, { form, path }: Slip) {
  const { taxableAmountNotDetermined, totalDistribution } = form.box2b ?? {};
  const box2b = `${path}box2b`;
  cell(ctx, X_BOXES, rowY(2), X_SPLIT, rowY(3), "2b Taxable amount not determined");
  checkbox(
    ctx,
    X_SPLIT - 16,
    rowY(2) + 19,
    taxableAmountNotDetermined,
    `${box2b}.taxableAmountNotDetermined`,
  );
  cell(ctx, X_SPLIT, rowY(2), X_TITLE, rowY(3), "Total distribution");
  checkbox(ctx, X_TITLE - 16, rowY(2) + 19, totalDistribution, `${box2b}.totalDistribution`);
  const xIra = X_BOXES + 52;
  cell(ctx, X_BOXES, rowY(5), xIra, rowY(6), "7 Distribution code(s)");
  drawText(ctx, form.box7, X_BOXES + 8, rowY(5) + 19, {
    size: 9,
    bold: true,
    field: `${path}box7`,
  });
  cell(ctx, xIra, rowY(5), X_SPLIT, rowY(6), "IRA/ SEP/ SIMPLE");
  checkbox(ctx, X_SPLIT - 16, rowY(5) + 19, form.box7IraSepSimple, `${path}box7IraSepSimple`);
  cell(ctx, X_SPLIT, rowY(5), X_TITLE, rowY(6), "8 Other");
  const box8 = { ...VALUE, field: form.box8 === undefined ? undefined : `${path}box8` };
  drawText(ctx, moneyText(form.box8) || "$", X_SPLIT + 5, rowY(5) + 19, box8);
  const percentField = (value: number | undefined, box: string) =>
    value === undefined ? undefined : `${path}${box}`;
  drawTextRight(ctx, `${percentText(form.box8Percent)} %`, X_TITLE - 5, rowY(5) + 19, {
    ...VALUE,
    field: percentField(form.box8Percent, "box8Percent"),
  });
  valueCell(
    ctx,
    X_BOXES,
    6,
    X_SPLIT,
    "9a Your percentage of total distribution",
    `${percentText(form.box9a)} %`,
    percentField(form.box9a, "box9a"),
  );
}

/* Boxes 14 to 19: the state row and the local row, three boxes each. */
function drawStateAndLocal(ctx: Ctx, { form, path }: Slip) {
  const width = (X_TITLE - X_BOXES) / 3;
  const columns = [X_BOXES, X_BOXES + width, X_BOXES + 2 * width, X_TITLE];
  const rows: Array<[number, Array<[string, string, string]>]> = [
    [
      7,
      [
        ["14 State tax withheld", moneyText(form.box14), "box14"],
        ["15 State/Payer’s state no.", form.box15 ?? "", "box15"],
        ["16 State distribution", moneyText(form.box16), "box16"],
      ],
    ],
    [
      8,
      [
        ["17 Local tax withheld", moneyText(form.box17), "box17"],
        ["18 Name of locality", form.box18 ?? "", "box18"],
        ["19 Local distribution", moneyText(form.box19), "box19"],
      ],
    ],
  ];
  rows.forEach(([row, boxes]) =>
    boxes.forEach(([label, text, box], index) =>
      valueCell(ctx, columns[index], row, columns[index + 1], label, text, `${path}${box}`),
    ),
  );
}

/* The form's name in the cell beside boxes 1 to 2a, and its title and Copy B in the right column. */
function drawTitle(ctx: Ctx, taxYear: number) {
  drawBox(ctx, X_SPLIT, rowY(0), X_TITLE - X_SPLIT, rowY(2) - rowY(0));
  drawText(ctx, "OMB No. 1545-0119", X_SPLIT + 5, rowY(0) + 4, { size: 6 });
  drawText(ctx, String(taxYear), X_SPLIT + 35, rowY(0) + 16, { size: 14, bold: true });
  drawText(ctx, "Form 1099-R", X_SPLIT + 26, rowY(0) + 38, { size: 9, bold: true });
  drawBox(ctx, X_TITLE, rowY(0), X_END - X_TITLE, rowY(9) - rowY(0));
  const title =
    "Distributions From Pensions, Annuities, Retirement or Profit-Sharing Plans, IRAs, Insurance Contracts, etc.";
  drawWrapped(ctx, title, X_TITLE + 5, rowY(0) + 5, X_END - X_TITLE - 10, { size: 7, bold: true });
  drawText(ctx, "Copy B", X_TITLE + 5, rowY(3) + 6, { size: 10, bold: true });
  const notice =
    "Report this income on your federal tax return. If this form shows federal income tax withheld in box 4, attach this copy to your return. This information is being furnished to the IRS.";
  drawWrapped(ctx, notice, X_TITLE + 5, rowY(3) + 22, X_END - X_TITLE - 10, { size: 6 });
}

function drawEdges(ctx: Ctx, corrected: boolean | undefined) {
  checkbox(ctx, X_BOXES - 60, Y_TOP - 12, corrected, "corrected");
  drawText(ctx, "CORRECTED (if checked)", X_BOXES - 48, Y_TOP - 11, { size: 8 });
  const yFooter = rowY(9) + 4;
  drawText(ctx, "Form 1099-R", X_LEFT, yFooter, { size: 8, bold: true });
  drawText(ctx, "www.irs.gov/Form1099R", X_BOXES - 40, yFooter, { size: 6.5 });
  drawTextRight(ctx, "Department of the Treasury - Internal Revenue Service", X_END, yFooter, {
    size: 6.5,
  });
}

export const distributionIrs: DrawLayout<PrintedDistribution> = (ctx, form, parties, taxYear) => {
  const slips: Slip[] = [
    { form, path: "" },
    ...(form.more ?? []).map((other, index) => ({ form: other, path: `more.${index}.` })),
  ];
  slips.forEach((slip, index) => {
    if (index > 0) ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
    drawPayer(ctx, slip, form, parties);
    drawRecipient(ctx, slip, parties);
    drawAmounts(ctx, slip);
    drawCodesAndChecks(ctx, slip);
    drawStateAndLocal(ctx, slip);
    drawTitle(ctx, taxYear);
    drawEdges(ctx, form.corrected);
  });
};

const documentParties = (flat: Form1099RParties): DocumentParties => ({
  issuer: {
    street: flat.payerStreet,
    cityStateZip: flat.payerCityStateZip,
    phone: flat.payerPhone,
  },
  recipient: {
    name: flat.recipientName,
    tin: flat.recipientTin,
    street: flat.recipientStreet,
    cityStateZip: flat.recipientCityStateZip,
  },
  accountNumber: flat.accountNumber,
});

export async function form1099RPdf(
  form: RetirementDistributionFactValue,
  parties: Form1099RParties,
  taxYear: number,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const ctx: Ctx = {
    page,
    reg: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
  distributionIrs(ctx, form, documentParties(parties), taxYear);
  return doc.save();
}
