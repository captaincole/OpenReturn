/*
 * A mortgage servicer's year-end statement in place of Form 1098: the boxes as a
 * list with dotted lines, then what went in and out of escrow. Capitals in
 * Courier, as the servicers' older systems print. The samples it was compared
 * with are in README.md.
 */

import { rgb } from "@cantoo/pdf-lib";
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
import type { MortgageAccount, MortgageInterestValue } from "./form1098.js";
import type { DocumentParties, DrawLayout } from "./layout.js";
import { drawFitted, maskTin, withTypeface } from "./printing.js";

const X_LEFT = 42;
const X_END = 570;
const LINE = 12.5;
const Y_BOTTOM = 720;
const WHITE = rgb(1, 1, 1);
const SIZE = 9;

/* A statement whose balances do not add up would test nothing. */
function checkAccount(name: string, { propertyTax, escrow, principal }: MortgageAccount) {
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
function drawEntry(
  ctx: Ctx,
  yPos: number,
  label: string,
  value: string,
  field: string | undefined,
  bold = false,
): number {
  const font = bold ? ctx.bold : ctx.reg;
  drawText(ctx, label, X_LEFT + 5, yPos, { size: SIZE, bold });
  if (value !== "")
    drawFitted(ctx, value, 390, yPos, X_END - 395, { size: SIZE, bold, right: true, field });
  const start = X_LEFT + 9 + widthOf(font, label, SIZE);
  const end = value === "" ? X_END - 5 : X_END - 9 - Math.min(widthOf(font, value, SIZE), 175);
  const dots = Math.floor((end - start) / widthOf(ctx.reg, ".", SIZE));
  if (dots > 2) drawTextRight(ctx, ".".repeat(dots), end, yPos, { size: SIZE });
  return yPos + LINE;
}

function drawHead(
  ctx: Ctx,
  form: MortgageInterestValue,
  { issuer, recipient, accountNumber }: DocumentParties,
  taxYear: number,
) {
  const yLender = drawFitted(ctx, form.lenderName.toUpperCase(), X_LEFT, 34, 290, {
    size: 11,
    bold: true,
    maxLines: 2,
    lineGap: 1,
    field: "issuer.name",
  });
  const block = (lines: Array<[string, string]>, yPos: number) =>
    lines.forEach(([text, field], index) =>
      drawFitted(ctx, text.toUpperCase(), X_LEFT, yPos + index * 11, 290, { size: SIZE, field }),
    );
  block(
    [
      [issuer.street, "issuer.street"],
      [issuer.cityStateZip, "issuer.cityStateZip"],
    ],
    yLender + 1,
  );
  block(
    [
      [recipient.name, "recipient.name"],
      [recipient.street, "recipient.street"],
      [recipient.cityStateZip, "recipient.cityStateZip"],
    ],
    118,
  );
  drawTextRight(ctx, `${taxYear} ANNUAL TAX AND`, X_END, 34, { size: 11, bold: true });
  drawTextRight(ctx, "INTEREST STATEMENT", X_END, 46, { size: 11, bold: true });
  if (form.corrected === true)
    drawTextRight(ctx, "*** CORRECTED ***", X_END, 60, {
      size: 11,
      bold: true,
      field: "corrected",
    });
  const facts: Array<[string, string, string]> = [
    ["LOAN NUMBER", accountNumber ?? "", "accountNumber"],
    ["LENDER'S TIN", form.lenderTin, "issuer.tin"],
    ["BORROWER'S TIN", maskTin(recipient.tin), "recipient.tin"],
    ["CUSTOMER SERVICE", issuer.phone ?? "", "issuer.phone"],
  ];
  facts.forEach(([label, text, field], index) => {
    const yPos = 96 + index * 13;
    drawText(ctx, label, 350, yPos, { size: SIZE });
    drawFitted(ctx, text, 442, yPos, X_END - 442, { size: SIZE, right: true, field });
  });
}

const dollars = (amount: number | undefined) =>
  amount === undefined ? "" : `$${fmtMoney(amount)}`;

/* Every box of the form, in its order. A box with no value keeps its dotted line. */
function drawForm(ctx: Ctx, form: MortgageInterestValue, yTop: number): number {
  let yPos = drawBar(
    ctx,
    "SUBSTITUTE FORM 1098 - COPY B FOR PAYER/BORROWER",
    yTop,
    "OMB NO. 1545-1380",
  );
  const entries: Array<[label: string, value: string, field: string]> = [
    ["1.  MORTGAGE INTEREST RECEIVED FROM BORROWER(S)", dollars(form.box1), "box1"],
    ["2.  OUTSTANDING MORTGAGE PRINCIPAL", dollars(form.box2), "box2"],
    ["3.  MORTGAGE ORIGINATION DATE", form.box3 ?? "", "box3"],
    ["4.  REFUND OF OVERPAID INTEREST", dollars(form.box4), "box4"],
    ["5.  MORTGAGE INSURANCE PREMIUMS", dollars(form.box5), "box5"],
    ["6.  POINTS PAID ON PURCHASE OF PRINCIPAL RESIDENCE", dollars(form.box6), "box6"],
    ["7.  PROPERTY ADDRESS SAME AS BORROWER'S", form.box7SameAddress ? "X" : "", "box7SameAddress"],
  ];
  entries.forEach(([label, value, field], index) => {
    yPos = drawEntry(ctx, yPos, label, value, field, index === 0);
  });
  const written: Array<[string, string | undefined, string]> = [
    [
      "8.  PROPERTY SECURING MORTGAGE",
      form.box8PropertyAddress?.toUpperCase(),
      "box8PropertyAddress",
    ],
    ["10. OTHER", form.box10Other?.toUpperCase(), "box10Other"],
  ];
  const drawWritten = ([label, text, field]: (typeof written)[number]) => {
    drawText(ctx, label, X_LEFT + 5, yPos, { size: SIZE });
    const style = { size: SIZE, maxLines: 2, lineGap: LINE - SIZE, field };
    yPos = Math.max(drawFitted(ctx, text ?? "", 220, yPos, X_END - 225, style), yPos + LINE);
  };
  drawWritten(written[0]);
  yPos = drawEntry(ctx, yPos, "9.  NUMBER OF PROPERTIES", String(form.box9 ?? ""), "box9");
  drawWritten(written[1]);
  return drawEntry(ctx, yPos, "11. MORTGAGE ACQUISITION DATE", form.box11 ?? "", "box11") + 8;
}

function drawEscrow(ctx: Ctx, { propertyTax, escrow }: MortgageAccount, yTop: number): number {
  let yPos = drawBar(ctx, "ESCROW ACCOUNT ACTIVITY", yTop, "FOR YOUR INFORMATION");
  const path = "account.escrow";
  yPos = drawEntry(ctx, yPos, "BEGINNING BALANCE", dollars(escrow.beginning), `${path}.beginning`);
  yPos = drawEntry(ctx, yPos, "DEPOSITS", dollars(escrow.deposits), `${path}.deposits`);
  escrow.payments.forEach(({ date, paidTo, kind, amount }, index) => {
    if (yPos > Y_BOTTOM) {
      ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
      yPos = drawBar(ctx, "ESCROW ACCOUNT ACTIVITY, CONTINUED", 40);
    }
    const payment = `${path}.payments.${index}`;
    drawText(ctx, date, X_LEFT + 5, yPos, { size: SIZE, field: `${payment}.date` });
    drawText(ctx, kind.toUpperCase(), 112, yPos, { size: SIZE, field: `${payment}.kind` });
    const payee = { size: SIZE, field: `${payment}.paidTo` };
    drawFitted(ctx, paidTo.toUpperCase(), 218, yPos, 250, payee);
    drawTextRight(ctx, `$${fmtMoney(amount)}`, X_END - 5, yPos, {
      size: SIZE,
      field: `${payment}.amount`,
    });
    yPos += LINE;
  });
  yPos = drawEntry(ctx, yPos, "ENDING BALANCE", dollars(escrow.ending), `${path}.ending`);
  const taxes = "REAL ESTATE TAXES PAID FROM ESCROW";
  return drawEntry(ctx, yPos, taxes, dollars(propertyTax), "account.propertyTax", true) + 8;
}

function drawPrincipal(
  ctx: Ctx,
  principal: NonNullable<MortgageAccount["principal"]>,
  yTop: number,
): number {
  let yPos = drawBar(ctx, "PRINCIPAL BALANCE", yTop);
  const path = "account.principal";
  yPos = drawEntry(
    ctx,
    yPos,
    "BEGINNING BALANCE",
    dollars(principal.beginning),
    `${path}.beginning`,
  );
  yPos = drawEntry(ctx, yPos, "PRINCIPAL PAID", dollars(principal.paid), `${path}.paid`);
  return drawEntry(ctx, yPos, "ENDING BALANCE", dollars(principal.ending), `${path}.ending`) + 8;
}

export const mortgageServicer: DrawLayout<MortgageInterestValue> = (
  page,
  form,
  parties,
  taxYear,
) => {
  const ctx = withTypeface(page, "Courier");
  drawHead(ctx, form, parties, taxYear);
  let yPos = drawForm(ctx, form, 172);
  const { account } = form;
  if (account) {
    checkAccount(form.lenderName, account);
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
};
