/*
 * A broker's substitute Form 1099-B, Proceeds From Broker and Barter Exchange
 * Transactions, Copy B for Recipient: the short-term covered sales (Form 8949
 * box A), one row for each sale. The box numbers follow the official form for
 * 2025 (https://www.irs.gov/pub/irs-pdf/f1099b.pdf); the table follows the
 * samples that brokers publish. It prints only the values the facts hold.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import type { TradeFactValue } from "../../../src/facts/index.js";
import {
  PAGE_H,
  PAGE_W,
  SHADE,
  drawBox,
  drawLine,
  drawText,
  drawTextRight,
  drawWrapped,
  fmtMoney,
  type Ctx,
} from "./draw.js";

export interface BrokerStatementParties {
  brokerName: string;
  brokerStreet: string;
  brokerCityStateZip: string;
  brokerTin: string;
  accountNumber: string;
  recipientName: string;
  recipientTin: string;
  recipientStreet: string;
  recipientCityStateZip: string;
}

const X_LEFT = 36;
const X_END = 576;

type Column = { head: string[]; xRight: number; text: (sale: TradeFactValue) => string };

const COLUMNS: Column[] = [
  { head: ["Quantity"], xRight: 206, text: (sale) => String(sale.quantity ?? "") },
  { head: ["1b Date", "acquired"], xRight: 256, text: (sale) => sale.dateAcquired ?? "" },
  { head: ["1c Date sold", "or disposed"], xRight: 312, text: (sale) => sale.dateSold },
  { head: ["1d", "Proceeds"], xRight: 370, text: (sale) => fmtMoney(sale.proceeds) },
  {
    head: ["1e Cost or", "other basis"],
    xRight: 426,
    text: (sale) => (sale.costBasis === undefined ? "" : fmtMoney(sale.costBasis)),
  },
  { head: ["1f Accrued", "mkt. disc."], xRight: 476, text: () => "" },
  { head: ["1g Wash sale", "disallowed"], xRight: 530, text: () => "" },
  { head: ["4 Fed. tax", "withheld"], xRight: X_END, text: () => "" },
];

function drawParties(ctx: Ctx, parties: BrokerStatementParties, taxYear: number) {
  drawText(ctx, parties.brokerName, X_LEFT, 40, { size: 13, bold: true });
  drawTextRight(ctx, `${taxYear} Form 1099-B`, X_END, 40, { size: 13, bold: true });
  drawTextRight(ctx, "OMB No. 1545-0715", X_END, 58, { size: 7 });
  drawTextRight(ctx, "Copy B, For Recipient (keep for your records)", X_END, 68, { size: 7 });
  const payer = [
    parties.brokerStreet,
    parties.brokerCityStateZip,
    `Payer's TIN: ${parties.brokerTin}`,
  ];
  payer.forEach((line, index) => drawText(ctx, line, X_LEFT, 60 + index * 11, { size: 8 }));
  const recipient = [
    `Recipient: ${parties.recipientName}`,
    parties.recipientStreet,
    parties.recipientCityStateZip,
    `Recipient's TIN: ${parties.recipientTin}`,
    `Account number: ${parties.accountNumber}`,
  ];
  recipient.forEach((line, index) => drawText(ctx, line, X_LEFT, 106 + index * 11, { size: 8 }));
}

function drawHeading(ctx: Ctx) {
  drawText(ctx, "Proceeds From Broker and Barter Exchange Transactions", X_LEFT, 178, {
    size: 11,
    bold: true,
  });
  drawText(
    ctx,
    "Short-term transactions for covered securities (box 2 Short-term). Report on Form 8949, Part I, with box A checked.",
    X_LEFT,
    195,
    { size: 8 },
  );
  drawText(
    ctx,
    "Box 12: basis reported to the IRS. Box 6: gross proceeds reported to the IRS.",
    X_LEFT,
    206,
    { size: 8 },
  );
  drawBox(ctx, X_LEFT, 222, X_END - X_LEFT, 24, { fill: SHADE });
  drawText(ctx, "1a Description of property", X_LEFT + 3, 226, { size: 6.5, bold: true });
  drawText(ctx, "(CUSIP / symbol)", X_LEFT + 3, 235, { size: 6.5, bold: true });
  for (const { head, xRight } of COLUMNS) {
    head.forEach((line, index) =>
      drawTextRight(ctx, line, xRight - 2, 226 + index * 9, { size: 6.5, bold: true }),
    );
  }
}

/* One sale, two text lines: the box values, then the CUSIP and symbol. */
function drawSale(ctx: Ctx, sale: TradeFactValue, yPos: number) {
  drawText(ctx, sale.description, X_LEFT + 3, yPos, { size: 8, bold: true });
  drawText(ctx, `${sale.cusip ?? ""} / ${sale.symbol ?? ""}`, X_LEFT + 3, yPos + 11, { size: 7 });
  for (const { xRight, text } of COLUMNS) {
    drawTextRight(ctx, text(sale), xRight - 2, yPos, { size: 8 });
  }
  drawLine(ctx, X_LEFT, yPos + 22, X_END, yPos + 22);
}

const NOTES = [
  "Equity awards: for shares granted or acquired after 2013, the IRS does not let us add the income you recognized at vesting or exercise to the cost basis in box 1e. Your cost basis may need an adjustment on Form 8949. See your Stock Plan Transactions Supplement.",
  "This is important tax information and is being furnished to the IRS. If you are required to file a return, a negligence penalty or other sanction may be imposed on you if this income is taxable and the IRS determines that it has not been reported.",
];

export async function form1099BPdf(
  sales: readonly TradeFactValue[],
  parties: BrokerStatementParties,
  taxYear: number,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const ctx: Ctx = {
    page: doc.addPage([PAGE_W, PAGE_H]),
    reg: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
  drawParties(ctx, parties, taxYear);
  drawHeading(ctx);
  sales.forEach((sale, index) => drawSale(ctx, sale, 252 + index * 28));
  const yNotes = 252 + sales.length * 28 + 16;
  NOTES.reduce(
    (yPos, note) => drawWrapped(ctx, note, X_LEFT, yPos, X_END - X_LEFT, { size: 7.5 }) + 6,
    yNotes,
  );
  return doc.save();
}
