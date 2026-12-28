/*
 * Form 1098, Mortgage Interest Statement, Copy B for Payer/Borrower.
 * Box numbers and labels follow the official IRS Form 1098 (Rev. January 2022,
 * continuous-use for 2025): https://www.irs.gov/pub/irs-pdf/f1098.pdf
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

export interface Form1098Data {
  taxYear?: number;
  lenderName: string;
  lenderTin: string;
  lenderStreet: string;
  lenderCityStateZip: string;
  lenderPhone?: string;
  borrowerName: string;
  borrowerTin: string;
  borrowerStreet: string;
  borrowerCityStateZip: string;
  accountNumber?: string;
  box1: number; // Mortgage interest received from payer(s)/borrower(s)
  box2?: number; // Outstanding mortgage principal
  box3?: string; // Mortgage origination date (MM/DD/YYYY)
  box4?: number; // Refund of overpaid interest
  box5?: number; // Mortgage insurance premiums
  box6?: number; // Points paid on purchase of principal residence
  box7SameAddress?: boolean;
  box8PropertyAddress?: string;
  box10Other?: string;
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

export async function form1098Pdf(data: Form1098Data): Promise<Uint8Array> {
  const taxYear = data.taxYear ?? 2025;
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  const ctx: Ctx = { page, reg, bold, italic };

  // Left column: Recipient/Lender, TINs, Payer/Borrower, Account number
  cell(
    ctx,
    X_LEFT,
    Y_TOP,
    X_MID,
    ROW * 3,
    "RECIPIENT’S/LENDER’S name, street address, city or town, state or province, country, ZIP or foreign postal code, and telephone no.",
  );
  const lenderLines = [data.lenderName, data.lenderStreet, data.lenderCityStateZip];
  if (data.lenderPhone) lenderLines.push(data.lenderPhone);
  lenderLines.forEach((line, index) =>
    drawText(ctx, line, X_LEFT + 6, Y_TOP + 28 + index * 12, { size: 9 }),
  );

  const xTinSplit = X_LEFT + 132;
  cell(ctx, X_LEFT, Y_TOP + ROW * 3, xTinSplit, ROW, "RECIPIENT’S/LENDER’S TIN");
  drawText(ctx, data.lenderTin, X_LEFT + 6, Y_TOP + ROW * 3 + 18, { size: 9 });
  cell(ctx, xTinSplit, Y_TOP + ROW * 3, X_MID, ROW, "PAYER’S/BORROWER’S TIN");
  drawText(ctx, data.borrowerTin, xTinSplit + 6, Y_TOP + ROW * 3 + 18, { size: 9 });

  cell(ctx, X_LEFT, Y_TOP + ROW * 4, X_MID, ROW, "PAYER’S/BORROWER’S name");
  drawText(ctx, data.borrowerName, X_LEFT + 6, Y_TOP + ROW * 4 + 18, { size: 9 });

  cell(ctx, X_LEFT, Y_TOP + ROW * 5, X_MID, ROW, "Street address (including apt. no.)");
  drawText(ctx, data.borrowerStreet, X_LEFT + 6, Y_TOP + ROW * 5 + 18, { size: 9 });

  cell(
    ctx,
    X_LEFT,
    Y_TOP + ROW * 6,
    X_MID,
    ROW,
    "City or town, state or province, country, and ZIP or foreign postal code",
  );
  drawText(ctx, data.borrowerCityStateZip, X_LEFT + 6, Y_TOP + ROW * 6 + 18, { size: 9 });

  cell(ctx, X_LEFT, Y_TOP + ROW * 7, X_MID, ROW, "Account number (see instructions)");
  drawText(ctx, data.accountNumber ?? "", X_LEFT + 6, Y_TOP + ROW * 7 + 18, { size: 9 });

  // Right column: Title + Boxes 1 through 10
  cell(
    ctx,
    X_MID,
    Y_TOP,
    X_SPLIT,
    ROW * 2,
    "1 Mortgage interest received from payer(s)/borrower(s)",
  );
  drawTextRight(ctx, money(data.box1), X_SPLIT - 6, Y_TOP + 46, { size: 10, bold: true });

  drawBox(ctx, X_SPLIT, Y_TOP, X_END - X_SPLIT, ROW * 2);
  drawText(ctx, "OMB No. 1545-1380", X_SPLIT + 6, Y_TOP + 6, { size: 6.5 });
  drawText(ctx, "Form", X_SPLIT + 6, Y_TOP + 22, { size: 8 });
  drawText(ctx, "1098", X_SPLIT + 28, Y_TOP + 16, { size: 14, bold: true });
  drawText(ctx, `For calendar year ${taxYear}`, X_SPLIT + 6, Y_TOP + 36, { size: 7.5, bold: true });
  drawText(ctx, "Mortgage Interest Statement", X_SPLIT + 6, Y_TOP + 49, { size: 7.5, bold: true });

  const pairs: Array<[[string, string], [string, string]]> = [
    [
      ["2 Outstanding mortgage principal", money(data.box2)],
      ["3 Mortgage origination date", data.box3 ?? ""],
    ],
    [
      ["4 Refund of overpaid interest", money(data.box4)],
      ["5 Mortgage insurance premiums", money(data.box5)],
    ],
    [
      ["6 Points paid on purchase of principal residence", money(data.box6)],
      [
        "7 If address of property securing mortgage is the same as PAYER'S/BORROWER'S address, the box is checked",
        data.box7SameAddress === true ? "[X]" : "[ ]",
      ],
    ],
  ];
  pairs.forEach(([left, right], index) => {
    const yRow = Y_TOP + ROW * (2 + index);
    cell(ctx, X_MID, yRow, X_SPLIT, ROW, left[0]);
    drawTextRight(ctx, left[1], X_SPLIT - 6, yRow + 20, { size: 9 });
    cell(ctx, X_SPLIT, yRow, X_END, ROW, right[0]);
    drawTextRight(ctx, right[1], X_END - 6, yRow + 20, { size: 9 });
  });

  cell(
    ctx,
    X_MID,
    Y_TOP + ROW * 5,
    X_END,
    ROW * 1.5,
    "8 Address or description of property securing mortgage (see instructions)",
  );
  if (data.box8PropertyAddress) {
    drawWrapped(
      ctx,
      data.box8PropertyAddress,
      X_MID + 6,
      Y_TOP + ROW * 5 + 22,
      X_END - X_MID - 12,
      {
        size: 8.5,
      },
    );
  }

  cell(ctx, X_MID, Y_TOP + ROW * 6.5, X_END, ROW * 1.5, "10 Other");
  if (data.box10Other) {
    drawWrapped(ctx, data.box10Other, X_MID + 6, Y_TOP + ROW * 6.5 + 20, X_END - X_MID - 12, {
      size: 8.5,
    });
  }

  const yFoot = Y_TOP + ROW * 8 + 14;
  drawText(ctx, "Form 1098 (Rev. 1-2022)  Copy B For Payer/Borrower", X_LEFT, yFoot, {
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

  return await doc.save();
}
