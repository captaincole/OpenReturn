/*
 * A bank's letter in place of Form 1099-INT: each account with its interest,
 * then the boxes it reports for all of them. Set in Times, like a letter.
 * The samples it was compared with are in README.md.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { InterestFactValue } from "../../../src/facts/index.js";
import {
  PAGE_H,
  PAGE_W,
  drawLine,
  drawText,
  drawTextRight,
  drawWrapped,
  fmtMoney,
  type Ctx,
} from "./draw.js";
import type { Form1099IntParties } from "./form1099Int.js";
import { drawFitted, markAsMadeUp, maskTin } from "./printing.js";

/* One of the accounts behind the boxes. The accounts add up to the boxes. */
export interface InterestAccount {
  accountNumber: string;
  description: string;
  box1?: number;
  box2?: number;
  box3?: number;
  box4?: number;
  box8?: number;
}

/* An InterestFactValue is a PrintedInterest: without accounts, the letter has the boxes alone. */
export interface PrintedInterest extends InterestFactValue {
  accounts?: InterestAccount[];
}

export interface BankLetterParties extends Form1099IntParties {
  payerPhone?: string;
}

const X_LEFT = 60;
const X_RIGHT = 552;
const ROW = 15;
const ACCOUNT_ROW = 27;

type AccountBox = Exclude<keyof InterestAccount, "accountNumber" | "description">;

const ACCOUNT_COLUMNS: Array<[box: AccountBox, line1: string, line2: string]> = [
  ["box1", "Interest", "Box 1"],
  ["box2", "Penalty", "Box 2"],
  ["box3", "U.S. bonds", "Box 3"],
  ["box4", "Tax withheld", "Box 4"],
  ["box8", "Tax-exempt", "Box 8"],
];

/* The letter prints the first four boxes always, the others when they hold a value. */
const BOXES: Array<[box: Exclude<keyof PrintedInterest, "accounts" | "foreignCurrency">, string]> =
  [
    ["box1", "Interest income"],
    ["box2", "Early withdrawal penalty"],
    ["box3", "Interest on U.S. Savings Bonds and Treasury obligations"],
    ["box4", "Federal income tax withheld"],
    ["box5", "Investment expenses"],
    ["box6", "Foreign tax paid"],
    ["box7", "Foreign country or U.S. territory"],
    ["box8", "Tax-exempt interest"],
    ["box9", "Specified private activity bond interest"],
    ["box10", "Market discount"],
    ["box11", "Bond premium"],
    ["box12", "Bond premium on Treasury obligations"],
    ["box13", "Bond premium on tax-exempt bond"],
    ["box15", "State"],
    ["box16", "State identification no."],
    ["box17", "State tax withheld"],
  ];

const NOTES = [
  "Box 1. Taxable interest paid or credited to your accounts during the year. It does not include the interest in box 3.",
  "Box 2. Interest or principal you gave up because you took money from a time deposit early. You may be able to deduct it.",
  "Box 3. Interest on U.S. Savings Bonds, Treasury bills, notes and bonds. It is exempt from state and local income tax.",
  "Box 4. Backup withholding. Include it as tax withheld on your income tax return.",
];

/* A letter whose accounts and boxes disagree would test nothing. */
function checkAccounts(form: PrintedInterest, accounts: InterestAccount[]) {
  for (const [box] of ACCOUNT_COLUMNS) {
    const total = accounts.reduce((sum, account) => sum + (account[box] ?? 0), 0);
    if (Math.abs(total - (form[box] ?? 0)) > 0.005)
      throw new Error(`${form.payerName}: the accounts add up to ${total} in ${box}`);
  }
}

function drawLetterhead(
  ctx: Ctx,
  payerName: string,
  { payerStreet, payerCityStateZip, payerPhone = "" }: BankLetterParties,
  year: number,
) {
  drawFitted(ctx, payerName, X_LEFT, 40, 330, {
    size: 19,
    bold: true,
    maxLines: 2,
    lineGap: 0,
  });
  let yLine = 38;
  for (const text of [payerStreet, payerCityStateZip, payerPhone])
    yLine = drawFitted(ctx, text, 402, yLine, X_RIGHT - 402, {
      size: 8.5,
      maxLines: 2,
      right: true,
    });
  if (yLine > 84) throw new Error(`${payerName}: the address has no room above the line`);
  drawLine(ctx, X_LEFT, 84, X_RIGHT, 84, { thickness: 1.5 });
  drawLine(ctx, X_LEFT, 87, X_RIGHT, 87, { thickness: 0.5 });
  drawText(ctx, `${year} INTEREST STATEMENT`, X_LEFT, 96, { size: 13, bold: true });
  drawText(ctx, "Substitute Form 1099-INT, Copy B for Recipient", X_LEFT, 112, {
    size: 9,
    italic: true,
  });
  drawTextRight(ctx, "OMB No. 1545-0112", X_RIGHT, 98, { size: 8.5 });
}

function drawRecipient(ctx: Ctx, form: PrintedInterest, parties: BankLetterParties) {
  const { recipientName, recipientStreet, recipientCityStateZip } = parties;
  [recipientName, recipientStreet, recipientCityStateZip].forEach((text, index) =>
    drawFitted(ctx, text, X_LEFT + 14, 146 + index * 13, 250, { size: 11 }),
  );
  const numbers: Array<[label: string, text: string]> = [
    ["Payer's TIN", form.payerTin ?? ""],
    ["Recipient's TIN", maskTin(parties.recipientTin)],
    [form.accounts ? "Customer number" : "Account number", parties.accountNumber ?? ""],
  ];
  numbers.forEach(([label, text], index) => {
    if (text === "") return;
    const yPos = 146 + index * 14;
    drawText(ctx, label, 346, yPos, { size: 10 });
    drawFitted(ctx, text, 430, yPos, X_RIGHT - 430, { size: 10, right: true });
  });
}

function drawAccountHead(ctx: Ctx, columns: typeof ACCOUNT_COLUMNS, yPos: number) {
  drawText(ctx, "Account", X_LEFT, yPos + 9, { size: 9, bold: true });
  columns.forEach(([, line1, line2], index) => {
    const xEnd = X_RIGHT - (columns.length - 1 - index) * 66;
    drawTextRight(ctx, line1, xEnd, yPos, { size: 9, bold: true });
    drawTextRight(ctx, line2, xEnd, yPos + 10, { size: 9, bold: true });
  });
  drawLine(ctx, X_LEFT, yPos + 22, X_RIGHT, yPos + 22);
}

/* One line for each account. Returns the y below the table. */
function drawAccounts(ctx: Ctx, accounts: InterestAccount[], yTop: number): number {
  const columns = ACCOUNT_COLUMNS.filter(([box]) =>
    accounts.some((account) => account[box] !== undefined),
  );
  const width = X_RIGHT - X_LEFT - columns.length * 66;
  let yPos = yTop + 26;
  drawAccountHead(ctx, columns, yTop);
  for (const account of accounts) {
    if (yPos > PAGE_H - 70) {
      ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
      drawAccountHead(ctx, columns, 50);
      yPos = 76;
    }
    drawFitted(ctx, account.description, X_LEFT, yPos, width - 6, {
      size: 10,
    });
    drawFitted(ctx, account.accountNumber, X_LEFT, yPos + 11.5, width - 6, {
      size: 8.5,
    });
    columns.forEach(([box], column) => {
      const amount = account[box];
      if (amount === undefined) return;
      const xEnd = X_RIGHT - (columns.length - 1 - column) * 66;
      drawTextRight(ctx, fmtMoney(amount), xEnd, yPos, { size: 10 });
    });
    yPos += ACCOUNT_ROW;
  }
  drawLine(ctx, X_LEFT, yPos - 2, X_RIGHT, yPos - 2);
  return yPos + 12;
}

/* The form's boxes, one under the other, with a dollar sign. Returns the y below. */
function drawBoxes(ctx: Ctx, form: PrintedInterest, yTop: number): number {
  const rows = BOXES.filter(([box], index) => index < 4 || form[box] !== undefined);
  drawText(ctx, "Amounts we reported to the Internal Revenue Service", X_LEFT, yTop, {
    size: 11,
    bold: true,
  });
  rows.forEach(([box, label], index) => {
    const yPos = yTop + 20 + index * ROW;
    const value = form[box];
    const bold = box === "box1";
    drawText(ctx, `Box ${box.slice(3)}`, X_LEFT + 14, yPos, { size: 10.5, bold });
    drawText(ctx, label, X_LEFT + 62, yPos, { size: 10.5, bold });
    const text = typeof value === "number" ? `$${fmtMoney(value)}` : String(value ?? "");
    drawTextRight(ctx, text, X_RIGHT - 60, yPos, { size: 10.5, bold });
  });
  return yTop + 20 + rows.length * ROW + 10;
}

export async function bankInterestLetterPdf(
  form: PrintedInterest,
  parties: BankLetterParties,
  taxYear: number,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const ctx: Ctx = {
    page: doc.addPage([PAGE_W, PAGE_H]),
    reg: await doc.embedFont(StandardFonts.TimesRoman),
    bold: await doc.embedFont(StandardFonts.TimesRomanBold),
    italic: await doc.embedFont(StandardFonts.TimesRomanItalic),
  };
  const { accounts } = form;
  drawLetterhead(ctx, form.payerName, parties, taxYear);
  drawRecipient(ctx, form, parties);
  const opening = accounts
    ? `Dear Customer: This is the interest we paid you in ${taxYear}, account by account. We report the total of your accounts on one Form 1099-INT.`
    : `Dear Customer: This is the interest we paid you in ${taxYear}. Keep this letter with your tax records.`;
  const width = X_RIGHT - X_LEFT;
  let yPos = drawWrapped(ctx, opening, X_LEFT, 208, width, { size: 10.5, lineGap: 3 }) + 12;
  if (accounts) {
    checkAccounts(form, accounts);
    yPos = drawAccounts(ctx, accounts, yPos);
  }
  const boxCount = BOXES.filter(([box]) => form[box] !== undefined).length + 4;
  if (yPos + boxCount * ROW > PAGE_H - 180) {
    ctx.page = ctx.page.doc.addPage([PAGE_W, PAGE_H]);
    yPos = 50;
  }
  yPos = drawBoxes(ctx, form, yPos);
  const notice =
    "This is important tax information and is being furnished to the Internal Revenue Service. If you are required to file a return, a negligence penalty or other sanction may be imposed on you if this income is taxable and the IRS determines that it has not been reported.";
  yPos = drawWrapped(ctx, notice, X_LEFT, yPos, width, { size: 9, lineGap: 2 }) + 14;
  drawText(ctx, "What the boxes mean", X_LEFT, yPos, { size: 9.5, bold: true });
  yPos += 14;
  for (const note of NOTES)
    yPos = drawWrapped(ctx, note, X_LEFT, yPos, width, { size: 9, lineGap: 2 }) + 3;
  markAsMadeUp(ctx);
  return doc.save();
}
