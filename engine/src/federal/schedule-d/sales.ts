/*
 * What Schedule D reads from the Form 8949 sales beyond the box totals: the
 * column (g) adjustments of each box (lines 1b, 2, 3, 8b, 9 and 10) and the
 * Part II rows that the 28% Rate Gain Worksheet takes (lines 1 and 2). Pure
 * functions of the boxed trades, so the resolver and the tests share them.
 */

import { isLongTermBox, type Form8949Box } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import type { BoxedTrade } from "../8949/copyPlan.js";

/*
 * Column (f) codes, one letter each, "in alphabetical order (for example,
 * 'BOQ')" (irs-8949-inst-2025::sec::part-ii::b28, b29). Code C: "You disposed of
 * collectibles" (part-ii::b31). Code Q: "You sold or exchanged QSB stock and
 * can exclude part of the gain", the exclusion "as a negative number" in
 * column (g) (part-ii::b36).
 */
export const COLLECTIBLES_CODE = "C";
export const SECTION_1202_CODE = "Q";

export function hasCode(trade: BoxedTrade, code: string): boolean {
  return [...(trade.trade.adjustmentCode ?? "").toUpperCase()].includes(code);
}

/*
 * Column (g) of each box: "Enter in this column any necessary adjustments to
 * gain (or loss)" (part-ii::b29), added across every row with cents kept. A box
 * whose rows hold no adjustment has no entry, so the line stays blank.
 */
export function adjustmentsByBox(
  trades: readonly BoxedTrade[],
): Partial<Record<Form8949Box, number>> {
  const out: Partial<Record<Form8949Box, number>> = {};
  for (const boxed of trades) {
    const amount = boxed.trade.adjustmentAmount;
    if (amount === undefined || amount === 0) continue;
    out[boxed.box] = sum(out[boxed.box], amount);
  }
  return out;
}

/* A Form 8949 row's column (h) as printed: rounded (d) − rounded (e) + rounded (g). */
function rowGainOrLoss(boxed: BoxedTrade): number {
  return (
    roundDollars(boxed.trade.proceeds) -
    roundDollars(boxed.basis ?? 0) +
    roundDollars(boxed.trade.adjustmentAmount ?? 0)
  );
}

/*
 * Section 1202 exclusion percentages by the date the stock was acquired
 * (irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01): "on or
 * before February 17, 2009 ... up to 50% ... However, you can exclude up to 60%
 * ... on certain empowerment zone business stock"; "after February 17, 2009, and
 * before September 28, 2010 ... up to 75%"; "after September 27, 2010 ... up to
 * 100%". Line 2 of the 28% Rate Gain Worksheet takes "1/3 of any section 1202
 * exclusion ... that is 75% of the gain" and nothing for 100%
 * (irs-1040sd-inst-2025::sec::line-18::b02).
 */
const LAST_DAY_OF_HALF_EXCLUSION = 20090217;
const LAST_DAY_OF_75_PERCENT = 20100927;
const SEVENTY_FIVE_PERCENT_SHARE = 1 / 3;
const TWO_DIGIT_YEAR_BASE = 2000;

/* "MM/DD/YY" or "MM/DD/YYYY" as a number YYYYMMDD; undefined for "VARIOUS" or a blank. */
export function dateNumber(text: string | undefined): number | undefined {
  const parts = (text ?? "").trim().split("/").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) return undefined;
  const [month, day, printedYear] = parts;
  const year = printedYear < 100 ? printedYear + TWO_DIGIT_YEAR_BASE : printedYear;
  return year * 10000 + month * 100 + day;
}

/* The line 2 entry for one code Q row: a share of the exclusion, or why it is not known. */
export function section1202Entry(
  exclusion: number,
  dateAcquired: string | undefined,
): { entry: number } | { gap: string } {
  const acquired = dateNumber(dateAcquired);
  if (acquired === undefined) {
    return {
      gap: "A Form 8949 row with code Q has no date acquired, so its section 1202 exclusion percentage (50%, 75% or 100%) is not known.",
    };
  }
  if (acquired > LAST_DAY_OF_75_PERCENT) return { entry: 0 };
  if (acquired > LAST_DAY_OF_HALF_EXCLUSION)
    return { entry: exclusion * SEVENTY_FIVE_PERCENT_SHARE };
  return {
    gap: "A Form 8949 row with code Q holds stock acquired on or before February 17, 2009: its exclusion is 50%, or 60% for empowerment zone business stock, and no fact says which.",
  };
}

/* Lines 1 and 2 of the 28% Rate Gain Worksheet, from Form 8949 Part II. */
export interface SalesRate28 {
  /* A code C or code Q row in Part II: the worksheet is required (line-18::b01). */
  present: boolean;
  /* Line 1: the collectibles rows' column (h). */
  collectibles: number;
  /* Line 2: the code Q entries, a positive amount, cents kept. */
  section1202: number;
  /* A row whose amount waits for an exchange rate. */
  waits?: boolean;
  gap?: string;
}

const SECTION_1202_WITH_OTHER_CODES =
  "A Form 8949 row has code Q with another code, so column (g) holds a net adjustment and its section 1202 exclusion is not known.";

/* A code Q row's line 2 entry: the excluded gain is column (g) as a positive amount. */
function exclusionEntry(boxed: BoxedTrade): { entry: number } | { gap: string } {
  if ((boxed.trade.adjustmentCode ?? "").trim().length !== SECTION_1202_CODE.length) {
    return { gap: SECTION_1202_WITH_OTHER_CODES };
  }
  return section1202Entry(-(boxed.trade.adjustmentAmount ?? 0), boxed.trade.dateAcquired);
}

export function salesRate28(trades: readonly BoxedTrade[]): SalesRate28 {
  const rows = trades.filter(
    (boxed) =>
      isLongTermBox(boxed.box) &&
      (hasCode(boxed, COLLECTIBLES_CODE) || hasCode(boxed, SECTION_1202_CODE)),
  );
  const result: SalesRate28 = { present: rows.length > 0, collectibles: 0, section1202: 0 };
  for (const boxed of rows) {
    if (boxed.rateGap !== undefined) result.gap ??= boxed.rateGap;
    if (boxed.waitsForRate === true) result.waits = true;
    if (boxed.rateGap !== undefined || boxed.waitsForRate === true) continue;
    if (hasCode(boxed, COLLECTIBLES_CODE)) {
      result.collectibles = sum(result.collectibles, rowGainOrLoss(boxed));
    }
    if (!hasCode(boxed, SECTION_1202_CODE)) continue;
    const entry = exclusionEntry(boxed);
    if ("gap" in entry) result.gap ??= entry.gap;
    else result.section1202 = sum(result.section1202, entry.entry);
  }
  return result;
}
