/*
 * Form 1098, Mortgage Interest Statement, Copy B for Payer/Borrower.
 * Box numbers and labels follow the official form for 2025 (Rev. April 2025):
 * https://www.irs.gov/pub/irs-prior/f1098--2025.pdf
 * The form for 2024 (Rev. January 2022) has the same boxes.
 * A servicer's own statement is in mortgageServicerLetter.ts.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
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
import { revisedIn2025, type DocumentParties, type DrawLayout } from "./layout.js";
import { drawFitted } from "./printing.js";

/* One payment the servicer made from the escrow account. */
export interface EscrowPayment {
  date: string; // MM/DD/YYYY
  paidTo: string;
  kind: "property tax" | "insurance" | "mortgage insurance";
  amount: number;
}

/* What a servicer's statement adds to the form. The amounts must add up. */
export interface MortgageAccount {
  /* Paid from escrow. Not a box of the form: on the return it is the filer's answer. */
  propertyTax: number;
  escrow: { beginning: number; deposits: number; payments: EscrowPayment[]; ending: number };
  principal?: { beginning: number; paid: number; ending: number };
}

export interface MortgageInterestValue {
  lenderName: string;
  lenderTin: string;
  box1: number; // Mortgage interest received from payer(s)/borrower(s)
  box2?: number; // Outstanding mortgage principal
  box3?: string; // Mortgage origination date (MM/DD/YYYY)
  box4?: number; // Refund of overpaid interest
  box5?: number; // Mortgage insurance premiums
  box6?: number; // Points paid on purchase of principal residence
  box7SameAddress?: boolean;
  box8PropertyAddress?: string;
  box9?: number; // Number of properties securing the mortgage
  box10Other?: string;
  box11?: string; // Mortgage acquisition date (MM/DD/YYYY)
  corrected?: boolean;
  /* Printed by the servicer's layout alone. */
  account?: MortgageAccount;
}

export interface Form1098Data extends MortgageInterestValue {
  taxYear?: number;
  lenderStreet: string;
  lenderCityStateZip: string;
  lenderPhone?: string;
  borrowerName: string;
  borrowerTin: string;
  borrowerStreet: string;
  borrowerCityStateZip: string;
  accountNumber?: string;
}

const X_LEFT = 36;
const X_MID = 300;
const X_SPLIT = 438;
const X_END = 576;
const Y_TOP = 40;
const ROW = 34;
const LABEL = { size: 6.5, lineGap: 1 };

function cell(ctx: Ctx, xPos: number, yPos: number, xEnd: number, height: number, label: string) {
  drawBox(ctx, xPos, yPos, xEnd - xPos, height);
  drawWrapped(ctx, label, xPos + 3, yPos + 3, xEnd - xPos - 6, LABEL);
}

const money = (amount: number | undefined): string =>
  amount === undefined ? "" : `$ ${fmtMoney(amount)}`;

/* Left column: lender, TINs, borrower and account number. */
function drawParties(ctx: Ctx, data: MortgageInterestValue, parties: DocumentParties) {
  const { issuer, recipient, accountNumber } = parties;
  const width = X_MID - X_LEFT - 12;
  cell(
    ctx,
    X_LEFT,
    Y_TOP,
    X_MID,
    ROW * 3,
    "RECIPIENT’S/LENDER’S name, street address, city or town, state or province, country, ZIP or foreign postal code, and telephone no.",
  );
  const lenderLines: Array<[string, string]> = [
    [data.lenderName, "issuer.name"],
    [issuer.street, "issuer.street"],
    [issuer.cityStateZip, "issuer.cityStateZip"],
  ];
  if (issuer.phone) lenderLines.push([issuer.phone, "issuer.phone"]);
  let yLine = Y_TOP + 28;
  for (const [text, field] of lenderLines) {
    const maxLines = field === "issuer.name" ? 2 : 1;
    yLine = drawFitted(ctx, text, X_LEFT + 6, yLine, width, {
      size: 9,
      maxLines,
      lineGap: 3,
      field,
    });
  }

  const xTinSplit = X_LEFT + 132;
  cell(ctx, X_LEFT, Y_TOP + ROW * 3, xTinSplit, ROW, "RECIPIENT’S/LENDER’S TIN");
  drawText(ctx, data.lenderTin, X_LEFT + 6, Y_TOP + ROW * 3 + 18, {
    size: 9,
    field: "issuer.tin",
  });
  cell(ctx, xTinSplit, Y_TOP + ROW * 3, X_MID, ROW, "PAYER’S/BORROWER’S TIN");
  drawText(ctx, recipient.tin, xTinSplit + 6, Y_TOP + ROW * 3 + 18, {
    size: 9,
    field: "recipient.tin",
  });

  const rows: Array<[label: string, text: string, field: string]> = [
    ["PAYER’S/BORROWER’S name", recipient.name, "recipient.name"],
    ["Street address (including apt. no.)", recipient.street, "recipient.street"],
    [
      "City or town, state or province, country, and ZIP or foreign postal code",
      recipient.cityStateZip,
      "recipient.cityStateZip",
    ],
  ];
  rows.forEach(([label, text, field], index) => {
    const yRow = Y_TOP + ROW * (4 + index);
    cell(ctx, X_LEFT, yRow, X_MID, ROW, label);
    drawFitted(ctx, text, X_LEFT + 6, yRow + 18, width, { size: 9, field });
  });
  cell(ctx, X_LEFT, Y_TOP + ROW * 7, X_MID, ROW, "Account number (see instructions)");
  drawText(ctx, accountNumber ?? "", X_LEFT + 6, Y_TOP + ROW * 7 + 18, {
    size: 9,
    field: "accountNumber",
  });
}

/* Right column: box 1 and the title, then boxes 2 to 7 in pairs. */
function drawBoxes(ctx: Ctx, data: MortgageInterestValue, taxYear: number) {
  cell(
    ctx,
    X_MID,
    Y_TOP,
    X_SPLIT,
    ROW * 2,
    "1 Mortgage interest received from payer(s)/borrower(s)",
  );
  drawTextRight(ctx, money(data.box1), X_SPLIT - 6, Y_TOP + 46, {
    size: 10,
    bold: true,
    field: "box1",
  });

  drawBox(ctx, X_SPLIT, Y_TOP, X_END - X_SPLIT, ROW * 2);
  drawText(ctx, "OMB No. 1545-1380", X_SPLIT + 6, Y_TOP + 6, { size: 6.5 });
  drawText(ctx, "Form", X_SPLIT + 6, Y_TOP + 22, { size: 8 });
  drawText(ctx, "1098", X_SPLIT + 28, Y_TOP + 16, { size: 14, bold: true });
  drawText(ctx, `For calendar year ${taxYear}`, X_SPLIT + 6, Y_TOP + 36, { size: 7.5, bold: true });
  drawText(ctx, "Mortgage Interest Statement", X_SPLIT + 6, Y_TOP + 49, { size: 7.5, bold: true });

  type Box = [label: string, text: string, field?: string];
  const pairs: Array<[Box, Box]> = [
    [
      ["2 Outstanding mortgage principal", money(data.box2), "box2"],
      ["3 Mortgage origination date", data.box3 ?? "", "box3"],
    ],
    [
      ["4 Refund of overpaid interest", money(data.box4), "box4"],
      ["5 Mortgage insurance premiums", money(data.box5), "box5"],
    ],
    [
      ["6 Points paid on purchase of principal residence", money(data.box6), "box6"],
      [
        "7 If address of property securing mortgage is the same as PAYER'S/BORROWER'S address, the box is checked",
        data.box7SameAddress === true ? "[X]" : "[ ]",
        data.box7SameAddress === true ? "box7SameAddress" : undefined,
      ],
    ],
  ];
  pairs.forEach(([left, right], index) => {
    const yRow = Y_TOP + ROW * (2 + index);
    cell(ctx, X_MID, yRow, X_SPLIT, ROW, left[0]);
    drawTextRight(ctx, left[1], X_SPLIT - 6, yRow + 20, { size: 9, field: left[2] });
    cell(ctx, X_SPLIT, yRow, X_END, ROW, right[0]);
    drawTextRight(ctx, right[1], X_END - 6, yRow + 20, { size: 9, field: right[2] });
  });
}

/* Boxes 8 to 11. Boxes 9 and 11 share the last row. */
function drawProperty(ctx: Ctx, data: MortgageInterestValue) {
  const wide = (label: string, row: number, yText: number, field: string, text?: string) => {
    cell(ctx, X_MID, Y_TOP + ROW * row, X_END, ROW * 1.5, label);
    if (!text) return;
    const style = { size: 8.5, maxLines: 2, field };
    drawFitted(ctx, text, X_MID + 6, Y_TOP + ROW * row + yText, X_END - X_MID - 12, style);
  };
  wide(
    "8 Address or description of property securing mortgage (see instructions)",
    5,
    22,
    "box8PropertyAddress",
    data.box8PropertyAddress,
  );
  wide("10 Other", 6.5, 20, "box10Other", data.box10Other);
  const yRow = Y_TOP + ROW * 8;
  cell(ctx, X_MID, yRow, X_SPLIT, ROW, "9 Number of properties securing the mortgage");
  drawTextRight(ctx, String(data.box9 ?? ""), X_SPLIT - 6, yRow + 20, { size: 9, field: "box9" });
  cell(ctx, X_SPLIT, yRow, X_END, ROW, "11 Mortgage acquisition date");
  drawTextRight(ctx, data.box11 ?? "", X_END - 6, yRow + 20, { size: 9, field: "box11" });
}

export const mortgageIrs: DrawLayout<MortgageInterestValue> = (ctx, data, parties, taxYear) => {
  drawParties(ctx, data, parties);
  drawBoxes(ctx, data, taxYear);
  drawProperty(ctx, data);
  if (data.corrected === true) {
    drawText(ctx, "X", X_MID - 68, Y_TOP - 13, { size: 9, bold: true, field: "corrected" });
    drawText(ctx, "CORRECTED", X_MID - 56, Y_TOP - 12, { size: 8 });
  }
  const yFoot = Y_TOP + ROW * 9 + 14;
  const [, revision] = revisedIn2025(taxYear, ["Rev. January 2022", "Rev. 1-2022"]);
  drawText(ctx, `Form 1098 (${revision})  Copy B For Payer/Borrower`, X_LEFT, yFoot, {
    size: 8.5,
    bold: true,
  });
  drawTextRight(ctx, "Department of the Treasury - Internal Revenue Service", X_END, yFoot, {
    size: 7.5,
  });
  drawText(
    ctx,
    "The information in boxes 1 through 9 and 11 is important tax information and is being furnished to the IRS.",
    X_LEFT,
    yFoot + 14,
    { size: 7.5 },
  );
};

export async function form1098Pdf(data: Form1098Data): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  const parties: DocumentParties = {
    issuer: {
      street: data.lenderStreet,
      cityStateZip: data.lenderCityStateZip,
      phone: data.lenderPhone,
    },
    recipient: {
      name: data.borrowerName,
      tin: data.borrowerTin,
      street: data.borrowerStreet,
      cityStateZip: data.borrowerCityStateZip,
    },
    accountNumber: data.accountNumber,
  };
  mortgageIrs({ page, reg, bold, italic }, data, parties, data.taxYear ?? 2025);
  return await doc.save();
}
