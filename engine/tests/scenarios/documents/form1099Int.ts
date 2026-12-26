/*
 * Form 1099-INT, Interest Income, Copy B for Recipient. The box numbers and
 * labels follow the official form (Rev. January 2024, for 2025):
 * https://www.irs.gov/pub/irs-pdf/f1099int.pdf
 * It prints only the values the fact holds. The layout follows form1099Div.ts.
 * A bank's own letter is in bankInterestLetter.ts.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { InterestFactValue } from "../../../src/facts/index.js";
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
import { drawFitted } from "./printing.js";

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

/* A 1099-INT as printed. An InterestFactValue is a PrintedInterest. */
export interface PrintedInterest extends InterestFactValue {
  corrected?: boolean;
  /* For a bank's letter: one Form 1099-INT for all of a customer's accounts. */
  accounts?: InterestAccount[];
}

export interface Form1099IntParties {
  payerStreet: string;
  payerCityStateZip: string;
  recipientName: string;
  recipientTin: string;
  recipientStreet: string;
  recipientCityStateZip: string;
  accountNumber?: string;
}

const documentParties = (flat: Form1099IntParties): DocumentParties => ({
  issuer: { street: flat.payerStreet, cityStateZip: flat.payerCityStateZip },
  recipient: {
    name: flat.recipientName,
    tin: flat.recipientTin,
    street: flat.recipientStreet,
    cityStateZip: flat.recipientCityStateZip,
  },
  accountNumber: flat.accountNumber,
});

const X_LEFT = 36;
const X_MID = 300;
const X_SPLIT = 438;
const X_END = 576;
const Y_TOP = 40;
const ROW = 30;
const LABEL = { size: 6.5, lineGap: 1 };

function cell(ctx: Ctx, xPos: number, yPos: number, xEnd: number, height: number, label: string) {
  drawBox(ctx, xPos, yPos, xEnd - xPos, height);
  drawWrapped(ctx, label, xPos + 3, yPos + 3, xEnd - xPos - 6, LABEL);
}

const money = (amount: number | undefined) => (amount === undefined ? "" : `$ ${fmtMoney(amount)}`);

/*
 * The boxes, two to a row, in the official order: label, text and field. Box 14
 * (CUSIP) has no field: it prints blank.
 */
function boxRows(form: InterestFactValue): Array<Array<[string, string, string?]>> {
  return [
    [
      ["1 Interest income", money(form.box1), "box1"],
      ["2 Early withdrawal penalty", money(form.box2), "box2"],
    ],
    [
      ["3 Interest on U.S. Savings Bonds and Treasury obligations", money(form.box3), "box3"],
      ["4 Federal income tax withheld", money(form.box4), "box4"],
    ],
    [
      ["5 Investment expenses", money(form.box5), "box5"],
      ["6 Foreign tax paid", money(form.box6), "box6"],
    ],
    [
      ["7 Foreign country or U.S. territory", form.box7 ?? "", "box7"],
      ["8 Tax-exempt interest", money(form.box8), "box8"],
    ],
    [
      ["9 Specified private activity bond interest", money(form.box9), "box9"],
      ["10 Market discount", money(form.box10), "box10"],
    ],
    [
      ["11 Bond premium", money(form.box11), "box11"],
      ["12 Bond premium on Treasury obligations", money(form.box12), "box12"],
    ],
    [
      ["13 Bond premium on tax-exempt bond", money(form.box13), "box13"],
      ["14 Tax-exempt and tax credit bond CUSIP no.", ""],
    ],
    [
      ["15 State", form.box15 ?? "", "box15"],
      ["16 State identification no.", form.box16 ?? "", "box16"],
    ],
    [["17 State tax withheld", money(form.box17), "box17"]],
  ];
}

function drawBoxes(ctx: Ctx, form: InterestFactValue) {
  boxRows(form).forEach((row, index) => {
    const yPos = Y_TOP + index * ROW;
    row.forEach(([label, text, field], column) => {
      const xPos = column === 0 ? X_MID : X_SPLIT;
      const xEnd = column === 0 ? X_SPLIT : X_END;
      cell(ctx, xPos, yPos, xEnd, ROW, label);
      drawTextRight(ctx, text, xEnd - 6, yPos + 17, { size: 9, field });
    });
  });
}

function drawParties(ctx: Ctx, form: InterestFactValue, parties: DocumentParties) {
  const { issuer, recipient, accountNumber } = parties;
  const width = X_MID - X_LEFT - 12;
  const line = (text: string, yPos: number, field: string, maxLines = 1) =>
    drawFitted(ctx, text, X_LEFT + 6, yPos, width, { size: 9, field, maxLines, lineGap: 3 });
  cell(
    ctx,
    X_LEFT,
    Y_TOP,
    X_MID,
    90,
    "PAYER’S name, street address, city or town, state or province, country, ZIP or foreign postal code, and telephone no.",
  );
  const yStreet = line(form.payerName, Y_TOP + 28, "issuer.name", 2);
  line(issuer.street, yStreet, "issuer.street");
  const yPhone = line(issuer.cityStateZip, yStreet + 12, "issuer.cityStateZip");
  if (issuer.phone) line(issuer.phone, yPhone, "issuer.phone");
  const yTin = Y_TOP + 90;
  cell(ctx, X_LEFT, yTin, 168, ROW, "PAYER’S TIN");
  drawText(ctx, form.payerTin ?? "", X_LEFT + 6, yTin + 15, { size: 9, field: "issuer.tin" });
  cell(ctx, 168, yTin, X_MID, ROW, "RECIPIENT’S TIN");
  drawText(ctx, recipient.tin, 174, yTin + 15, { size: 9, field: "recipient.tin" });
  const yName = yTin + ROW;
  cell(
    ctx,
    X_LEFT,
    yName,
    X_MID,
    60,
    "RECIPIENT’S name, street address (including apt. no.), city or town, state, and ZIP",
  );
  line(recipient.name, yName + 20, "recipient.name");
  line(recipient.street, yName + 32, "recipient.street");
  line(recipient.cityStateZip, yName + 44, "recipient.cityStateZip");
  const yAccount = yName + 60;
  cell(ctx, X_LEFT, yAccount, X_MID, ROW, "Account number (see instructions)");
  drawText(ctx, accountNumber ?? "", X_LEFT + 6, yAccount + 15, {
    size: 9,
    field: "accountNumber",
  });
}

function drawTitle(ctx: Ctx, taxYear: number) {
  const yBottom = Y_TOP + 9 * ROW + 8;
  drawText(
    ctx,
    `Form 1099-INT (Rev. January 2024)   For calendar year ${taxYear}   OMB No. 1545-0112`,
    X_LEFT,
    yBottom,
    { size: 8, bold: true },
  );
  drawText(ctx, "Interest Income — Copy B For Recipient", X_LEFT, yBottom + 12, {
    size: 10,
    bold: true,
  });
  drawWrapped(
    ctx,
    "This is important tax information and is being furnished to the IRS. Department of the Treasury - Internal Revenue Service. www.irs.gov/Form1099INT",
    X_LEFT,
    yBottom + 28,
    X_END - X_LEFT,
    { size: 7 },
  );
}

export const interestIrs: DrawLayout<PrintedInterest> = (ctx, form, parties, taxYear) => {
  drawParties(ctx, form, parties);
  drawBoxes(ctx, form);
  drawTitle(ctx, taxYear);
  if (form.corrected === true) {
    drawText(ctx, "X", X_MID - 68, Y_TOP - 13, { size: 9, bold: true, field: "corrected" });
    drawText(ctx, "CORRECTED", X_MID - 56, Y_TOP - 12, { size: 8 });
  }
};

export async function form1099IntPdf(
  form: InterestFactValue,
  parties: Form1099IntParties,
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
  interestIrs(ctx, form, documentParties(parties), taxYear);
  return doc.save();
}
