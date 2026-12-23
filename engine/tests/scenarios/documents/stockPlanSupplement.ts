/*
 * A broker's Stock Plan Transactions Supplement: the sales of employer shares,
 * with the income that was in wages and that box 1e of Form 1099-B leaves out.
 * No official form exists. The columns follow the samples that brokers publish
 * (the scenario's README names them). It prints only the values it is given.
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
import type { BrokerStatementParties } from "./form1099B.js";

export interface StockPlanSale {
  sale: TradeFactValue;
  /* The value of the sold shares at vesting: the amount that was in wages. */
  ordinaryIncome: number;
  adjustedCostBasis: number;
  adjustedGain: number;
  grantType: string;
  grantNumber: string;
}

const X_LEFT = 36;
const X_END = 576;

type Column = { head: string[]; xRight: number; text: (row: StockPlanSale) => string };

const COLUMNS: Column[] = [
  { head: ["Symbol"], xRight: 70, text: ({ sale }) => sale.symbol ?? "" },
  { head: ["Qty."], xRight: 96, text: ({ sale }) => String(sale.quantity ?? "") },
  { head: ["Date", "Acquired"], xRight: 138, text: ({ sale }) => sale.dateAcquired ?? "" },
  { head: ["Date Sold", "or Disposed"], xRight: 184, text: ({ sale }) => sale.dateSold },
  { head: ["Total", "Proceeds"], xRight: 232, text: ({ sale }) => fmtMoney(sale.proceeds) },
  { head: ["Cost", "Basis"], xRight: 268, text: ({ sale }) => fmtMoney(sale.costBasis ?? 0) },
  {
    head: ["Adjustment", "Amount (Ord-", "inary Income)"],
    xRight: 324,
    text: (row) => fmtMoney(row.ordinaryIncome),
  },
  {
    head: ["Adjusted", "Cost Basis"],
    xRight: 374,
    text: (row) => fmtMoney(row.adjustedCostBasis),
  },
  { head: ["Adjusted", "Gain (Loss)"], xRight: 420, text: (row) => fmtMoney(row.adjustedGain) },
  { head: ["Capital", "Gain Status"], xRight: 466, text: () => "Short" },
  { head: ["Covered/", "Non-Covered"], xRight: 514, text: () => "Covered" },
  { head: ["Grant", "Type"], xRight: 540, text: (row) => row.grantType },
  { head: ["Grant", "Number"], xRight: X_END, text: (row) => row.grantNumber },
];

function drawHeading(ctx: Ctx, parties: BrokerStatementParties, taxYear: number) {
  drawText(ctx, parties.brokerName, X_LEFT, 40, { size: 11, bold: true });
  drawText(ctx, "Stock Plan Transactions Supplement", X_LEFT, 60, { size: 15 });
  const intro = `This document gives you additional information about your ${taxYear} Stock Plan Transactions that is not reported on your Form 1099-B. It is not sent to the IRS.`;
  drawWrapped(ctx, intro, X_LEFT, 82, X_END - X_LEFT, { size: 8 });
  const lines = [
    parties.recipientName,
    `Account number: ${parties.accountNumber}`,
    `Reporting Period: January 1, ${taxYear} - December 31, ${taxYear}`,
  ];
  lines.forEach((line, index) => drawText(ctx, line, X_LEFT, 108 + index * 12, { size: 8.5 }));
  drawBox(ctx, X_LEFT, 152, X_END - X_LEFT, 32, { fill: SHADE });
  for (const { head, xRight } of COLUMNS) {
    head.forEach((line, index) =>
      drawTextRight(ctx, line, xRight - 2, 156 + index * 8.5, { size: 6.2, bold: true }),
    );
  }
}

function drawRow(ctx: Ctx, row: StockPlanSale, yPos: number) {
  for (const { xRight, text } of COLUMNS) {
    drawTextRight(ctx, text(row), xRight - 2, yPos, { size: 7 });
  }
  drawLine(ctx, X_LEFT, yPos + 13, X_END, yPos + 13);
}

const NOTE =
  "Adjustment Amount (Ordinary Income) is the income your employer reported to us for these shares. It is generally included in Box 1 of your Form W-2. Add it to the cost basis on your Form 1099-B to get your adjusted cost basis.";

export async function stockPlanSupplementPdf(
  rows: readonly StockPlanSale[],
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
  drawHeading(ctx, parties, taxYear);
  rows.forEach((row, index) => drawRow(ctx, row, 191 + index * 19));
  drawWrapped(ctx, NOTE, X_LEFT, 191 + rows.length * 19 + 12, X_END - X_LEFT, { size: 7.5 });
  return doc.save();
}
