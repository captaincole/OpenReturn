/*
 * IRS: one box per Form 8949 page, 11 rows per part. The engine keeps one
 * form; the renderer evaluates it once per copy and merges the pages.
 * Rows keep broker-statement (ingest) order.
 */

import type { Form8949Box, TradeFactValue } from "../../facts/index.js";
import { sum } from "../../money.js";
import type { RowAdjustment } from "./lines.js";

export const ROWS_PER_PAGE = 11;

const PART_I_BOXES: Form8949Box[] = [
  "partI.boxA",
  "partI.boxB",
  "partI.boxC",
  "partI.boxG",
  "partI.boxH",
  "partI.boxI",
];
const PART_II_BOXES: Form8949Box[] = [
  "partII.boxD",
  "partII.boxE",
  "partII.boxF",
  "partII.boxJ",
  "partII.boxK",
  "partII.boxL",
];

export interface BoxedTrade {
  trade: TradeFactValue;
  box: Form8949Box;
  basis?: number;
  /* A sale in a foreign currency whose rate is not recorded: its amounts, and its box's totals, wait. */
  waitsForRate?: boolean;
  /* A sale whose term or basis waits for an answer (partitionTrades.ts): its amounts, and its box's totals, wait. */
  waitsForAnswer?: boolean;
  /* Why a sale in a foreign currency cannot be converted: its amounts, and its box's totals, are unsupported. */
  rateGap?: string;
  /* Columns (f) and (g) (lines.ts rowAdjustment); absent: both blank. */
  adjustment?: RowAdjustment;
}

/* The sale's amounts wait: for its exchange rate, or for its term or basis. */
export function rowWaits(trade: BoxedTrade): boolean {
  return trade.waitsForRate === true || trade.waitsForAnswer === true;
}

export interface Form8949Page {
  box: Form8949Box;
  rows: BoxedTrade[];
}

export interface Form8949Copy {
  partI?: Form8949Page;
  partII?: Form8949Page;
}

/** Across every copy; not rounded. `waits`: a sale in the box waits (rowWaits). */
export interface BoxTotals {
  proceeds: number;
  cost: number;
  /* Column (g), the sum of every row's amount; 0 when no row has one. */
  adjustment: number;
  /* A row of the box prints an amount in column (g), -0- included. */
  adjusted?: boolean;
  waits?: boolean;
  /* A sale in the box cannot be converted (BoxedTrade.rateGap), or its column (g) is a gap. */
  gap?: string;
}

/*
 * DECISION (2026-11-29, by the author, 8949-2): each sale is its own row.
 * Exception 2 lets a taxpayer "report them on an attached statement" with one
 * total row per broker and code M (irs-8949-inst-2025::sec::part-ii::b06); the
 * general rule is "Enter the details of each transaction on a separate row"
 * (line-1::b02). The engine writes no attached statement, so it follows the
 * general rule and prints as many copies as the rows need.
 */
export function planForm8949Copies(trades: readonly BoxedTrade[]): Form8949Copy[] {
  const partI = pagesFor(trades, PART_I_BOXES);
  const partII = pagesFor(trades, PART_II_BOXES);
  const count = Math.max(partI.length, partII.length);
  return Array.from({ length: count }, (_, i) => ({ partI: partI[i], partII: partII[i] }));
}

export function totalsByBox(
  trades: readonly BoxedTrade[],
): Partial<Record<Form8949Box, BoxTotals>> {
  const out: Partial<Record<Form8949Box, BoxTotals>> = {};
  for (const trade of trades) {
    const totals = (out[trade.box] ??= { proceeds: 0, cost: 0, adjustment: 0 });
    totals.proceeds = sum(totals.proceeds, trade.trade.proceeds);
    totals.cost = sum(totals.cost, trade.basis);
    totals.adjustment = sum(totals.adjustment, trade.adjustment?.amount);
    if (trade.adjustment?.amount !== undefined) totals.adjusted = true;
    if (rowWaits(trade)) totals.waits = true;
    if (trade.rateGap !== undefined) totals.gap ??= trade.rateGap;
    if (trade.adjustment?.amountGap !== undefined) totals.gap ??= trade.adjustment.amountGap;
  }
  return out;
}

function pagesFor(trades: readonly BoxedTrade[], boxes: Form8949Box[]): Form8949Page[] {
  const pages: Form8949Page[] = [];
  for (const box of boxes) {
    const rows = trades.filter((trade) => trade.box === box);
    for (let i = 0; i < rows.length; i += ROWS_PER_PAGE) {
      pages.push({ box, rows: rows.slice(i, i + ROWS_PER_PAGE) });
    }
  }
  return pages;
}
