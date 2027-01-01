/*
 * A mortgage servicer's year-end statement in place of Form 1098: the boxes as a
 * list with dotted lines, then what went in and out of escrow. Capitals in
 * Courier, as the servicers' older systems print. The samples it was compared
 * with are in README.md.
 */

import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import {
  PAGE_H,
  PAGE_W,
  drawBox,
  drawText,
  drawTextRight,
  drawWrapped,
  fmtMoney,
  widthOf,
  type Ctx,
} from "./draw.js";
import type { Form1098Data } from "./form1098.js";
import { drawFitted, markAsMadeUp, maskTin } from "./printing.js";

/* One payment the servicer made from the escrow account. */
export interface EscrowPayment {
  date: string; // MM/DD/YYYY
  paidTo: string;
  kind: "property tax" | "insurance" | "mortgage insurance";
  amount: number;
}

/* What the statement adds to the form. The amounts must add up. */
export interface MortgageAccount {
  /* Paid from escrow. Not a box of the form: on the return it is the filer's answer. */
  propertyTax: number;
  escrow: { beginning: number; deposits: number; payments: EscrowPayment[]; ending: number };
  principal?: { beginning: number; paid: number; ending: number };
}

export interface MortgageStatementData extends Form1098Data {
  account?: MortgageAccount;
}

const X_LEFT = 42;
const X_END = 570;
const LINE = 12.5;
const Y_BOTTOM = 720;
const WHITE = rgb(1, 1, 1);
const SIZE = 9;

/* A statement whose balances do not add up would test nothing. */
function checkAccount(name: string, box2: number | undefined, account: MortgageAccount) {
  const { propertyTax, escrow, principal } = account;
  const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);
  const paid = sum(escrow.payments.map(({ amount }) => amount));
  const taxes = sum(
    escrow.payments.filter(({ kind }) => kind === "property tax").map(({ amount }) => amount),
  );
  const checks: Array<[string, number, number]> = [
    ["escrow", escrow.beginning + escrow.deposits - paid, escrow.ending],
    ["property tax", taxes, propertyTax],
  ];
  if (principal) checks.push(["principal", principal.beginning - principal.paid, principal.ending]);
  if (principal && box2 !== undefined) checks.push(["box 2", principal.beginning, box2]);
  for (const [what, computed, stated] of checks)
    if (Math.abs(computed - stated) > 0.005)
      throw new Error(`${name}: ${what} adds up to ${computed.toFixed(2)}, not ${stated}`);
}

function drawBar(ctx: Ctx, title: string, yPos: number, right = ""): number {
  drawBox(ctx, X_LEFT, yPos, X_END - X_LEFT, 14, { fill: rgb(0, 0, 0), borderWidth: 0 });
  drawText(ctx, title, X_LEFT + 5, yPos + 2.5, { size: SIZE, bold: true, color: WHITE });
  drawTextRight(ctx, right, X_END - 5, yPos + 2.5, { size: SIZE, bold: true, color: WHITE });
  return yPos + 19;
}

/* LABEL ........ $1,234.56 */
function drawEntry(ctx: Ctx, yPos: number, label: string, value: string, bold = false): number {
  const font = bold ? ctx.bold : ctx.reg;
  drawText(ctx, label, X_LEFT + 5, yPos, { size: SIZE, bold });
  if (value !== "")
    drawFitted(ctx, value, 390, yPos, X_END - 395, { size: SIZE, bold, right: true });
  const start = X_LEFT + 9 + widthOf(font, label, SIZE);
  const end = value === "" ? X_END - 5 : X_END - 9 - Math.min(widthOf(font, value, SIZE), 175);
  const dots = Math.floor((end - start) / widthOf(ctx.reg, ".", SIZE));
  if (dots > 2) drawTextRight(ctx, ".".repeat(dots), end, yPos, { size: SIZE });
  return yPos + LINE;
}

function drawHead(ctx: Ctx, form: MortgageStatementData, taxYear: number) {
  const yLender = drawFitted(ctx, form.lenderName.toUpperCase(), X_LEFT, 34, 290, {
    size: 11,
    bold: true,
    maxLines: 2,
    lineGap: 1,
  });
  const block = (lines: string[], yPos: number) =>
    lines.forEach((text, index) =>
      drawFitted(ctx, text.toUpperCase(), X_LEFT, yPos + index * 11, 290, { size: SIZE }),
    );
  block([form.lenderStreet, form.lenderCityStateZip], yLender + 1);
  block([form.borrowerName, form.borrowerStreet, form.borrowerCityStateZip], 118);
  drawTextRight(ctx, `${taxYear} ANNUAL TAX AND`, X_END, 34, { size: 11, bold: true });
  drawTextRight(ctx, "INTEREST STATEMENT", X_END, 46, { size: 11, bold: true });
  const facts: Array<[label: string, text: string]> = [
    ["LOAN NUMBER", form.accountNumber ?? ""],
    ["LENDER'S TIN", form.lenderTin],
    ["BORROWER'S TIN", maskTin(form.borrowerTin)],
    ["CUSTOMER SERVICE", form.lenderPhone ?? ""],
  ];
  facts.forEach(([label, text], index) => {
    const yPos = 96 + index * 13;
    drawText(ctx, label, 350, yPos, { size: SIZE });
    drawFitted(ctx, text, 442, yPos, X_END - 442, { size: SIZE, right: true });
  });
}

const dollars = (amount: number | undefined) =>
  amount === undefined ? "" : `$${fmtMoney(amount)}`;

/* Every box of the form, in its order. A box with no value keeps its dotted line. */
function drawForm(ctx: Ctx, form: MortgageStatementData, yTop: number): number {
  let yPos = drawBar(
    ctx,
    "SUBSTITUTE FORM 1098 - COPY B FOR PAYER/BORROWER",
    yTop,
    "OMB NO. 1545-1380",
  );
  const entries: Array<[label: string, value: string]> = [
    ["1.  MORTGAGE INTEREST RECEIVED FROM BORROWER(S)", dollars(form.box1)],
    ["2.  OUTSTANDING MORTGAGE PRINCIPAL", dollars(form.box2)],
    ["3.  MORTGAGE ORIGINATION DATE", form.box3 ?? ""],
    ["4.  REFUND OF OVERPAID INTEREST", dollars(form.box4)],
    ["5.  MORTGAGE INSURANCE PREMIUMS", dollars(form.box5)],
    ["6.  POINTS PAID ON PURCHASE OF PRINCIPAL RESIDENCE", dollars(form.box6)],
    ["7.  PROPERTY ADDRESS SAME AS BORROWER'S", form.box7SameAddress ? "X" : ""],
  ];
  entries.forEach(([label, value], index) => {
    yPos = drawEntry(ctx, yPos, label, value, index === 0);
  });
  const drawWritten = (label: string, text = "") => {
    drawText(ctx, label, X_LEFT + 5, yPos, { size: SIZE });
    const style = { size: SIZE, maxLines: 2, lineGap: LINE - SIZE };
    const yBelow = drawFitted(ctx, text.toUpperCase(), 220, yPos, X_END - 225, style);
    yPos = Math.max(yBelow, yPos + LINE);
  };
  drawWritten("8.  PROPERTY SECURING MORTGAGE", form.box8PropertyAddress);
  yPos = drawEntry(ctx, yPos, "9.  NUMBER OF PROPERTIES", "");
  drawWritten("10. OTHER", form.box10Other);
  return drawEntry(ctx, yPos, "11. MORTGAGE ACQUISITION DATE", "") + 8;
}

function drawEscrow(ctx: Ctx, { propertyTax, escrow }: MortgageAccount, yTop: number): number {
  let yPos = drawBar(ctx, "ESCROW ACCOUNT ACTIVITY", yTop, "FOR YOUR INFORMATION");
  yPos = drawEntry(ctx, yPos, "BEGINNING BALANCE", dollars(escrow.beginning));
  yPos = drawEntry(ctx, yPos, "DEPOSITS", dollars(escrow.deposits));
  for (const { date, paidTo, kind, amount } of escrow.payments) {
    if (yPos > Y_BOTTOM) {
      ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
      yPos = drawBar(ctx, "ESCROW ACCOUNT ACTIVITY, CONTINUED", 40);
    }
    drawText(ctx, date, X_LEFT + 5, yPos, { size: SIZE });
    drawText(ctx, kind.toUpperCase(), 112, yPos, { size: SIZE });
    const payee = { size: SIZE };
    drawFitted(ctx, paidTo.toUpperCase(), 218, yPos, 250, payee);
    drawTextRight(ctx, `$${fmtMoney(amount)}`, X_END - 5, yPos, {
      size: SIZE,
    });
    yPos += LINE;
  }
  yPos = drawEntry(ctx, yPos, "ENDING BALANCE", dollars(escrow.ending));
  const taxes = "REAL ESTATE TAXES PAID FROM ESCROW";
  return drawEntry(ctx, yPos, taxes, dollars(propertyTax), true) + 8;
}

function drawPrincipal(
  ctx: Ctx,
  principal: NonNullable<MortgageAccount["principal"]>,
  yTop: number,
): number {
  let yPos = drawBar(ctx, "PRINCIPAL BALANCE", yTop);
  yPos = drawEntry(ctx, yPos, "BEGINNING BALANCE", dollars(principal.beginning));
  yPos = drawEntry(ctx, yPos, "PRINCIPAL PAID", dollars(principal.paid));
  return drawEntry(ctx, yPos, "ENDING BALANCE", dollars(principal.ending)) + 8;
}

export async function mortgageServicerLetterPdf(form: MortgageStatementData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const ctx: Ctx = {
    page: doc.addPage([PAGE_W, PAGE_H]),
    reg: await doc.embedFont(StandardFonts.Courier),
    bold: await doc.embedFont(StandardFonts.CourierBold),
    italic: await doc.embedFont(StandardFonts.CourierOblique),
  };
  drawHead(ctx, form, form.taxYear ?? 2025);
  let yPos = drawForm(ctx, form, 172);
  const { account } = form;
  if (account) {
    checkAccount(form.lenderName, form.box2, account);
    yPos = drawEscrow(ctx, account, yPos);
    /* The balances and the notice take about 110 points. */
    if (yPos > Y_BOTTOM - 60) {
      ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
      yPos = 40;
    }
    if (account.principal) yPos = drawPrincipal(ctx, account.principal, yPos);
  }
  const notice =
    "The information in boxes 1 through 9 and 11 is important tax information and is being furnished to the IRS. If you are required to file a return, a negligence penalty or other sanction may be imposed on you if the IRS determines that an underpayment of tax results because you overstated a deduction for this mortgage interest. Real estate taxes are not reported to the IRS.";
  drawWrapped(ctx, notice, X_LEFT, yPos, X_END - X_LEFT, { size: 7.5, lineGap: 2 });
  markAsMadeUp(ctx);
  return doc.save();
}
