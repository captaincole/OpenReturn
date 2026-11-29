/*
 * Form 8883 from the section 338 facts (facts/kinds/section338Allocation.ts):
 * one statement per fact, with its figured lines or why they cannot be
 * figured. The form reports a deemed sale; it moves no amount to another line
 * of the individual's return. The U.S. shareholder's income from a foreign
 * target's deemed sale, and an S corporation shareholder's gain from a
 * section 338(h)(10) election, reach the return through the shareholder's own
 * forms (Form 5471, Schedule K-1), not through Form 8883.
 */

import {
  readSection338AllocationFacts,
  type Section338AllocationFact,
} from "../../facts/kinds/section338Allocation.js";
import type { OriginalStatementLines, SupplementalStatementLines } from "../8594/lines.js";
import {
  DECREASE_BELOW_ZERO,
  DEEMED_PRICE_BELOW_CLASS_I,
  adjustedGrossedUpBasis,
  aggregateDeemedSalesPrice,
  partIVLines,
  partVILines,
  partVLines,
  reasonRows,
  type DeemedPriceInputs,
  type PartIVLines,
} from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };
type FactValue = Section338AllocationFact["value"];

const TAX_YEAR = 2025;
const LAST_DAY_OF_YEAR = "12-31";

/* One Form 8883: its fact and its figured lines, or why they cannot be figured. */
export interface Form8883Statement {
  key: string;
  fact: FactValue;
  /* Lines 5a to 5d; line 5d is absent while a new target's stock answers are missing. */
  partIV?: Omit<PartIVLines, "line5d"> & { line5d?: number };
  original?: OriginalStatementLines;
  supplemental?: SupplementalStatementLines;
  /* Line 12's rows. */
  reasonRows?: string[];
  /* Why Part V or Part VI cannot be figured. */
  gap?: string;
}

/*
 * The year whose return carries the deemed sale: the old target's last day is
 * the acquisition date, and the new target's first day is the day after it
 * (irs-8883-inst-2025::sec::purpose-of-form::b01, ::when-and-how-to-file::b01, ::b02).
 */
export function deemedSaleYear(fact: FactValue): number {
  const year = Number(fact.acquisitionDate.slice(0, 4));
  const lastDay = fact.acquisitionDate.slice(5) === LAST_DAY_OF_YEAR;
  return fact.targetRole === "new_target" && lastDay ? year + 1 : year;
}

function yearGap(fact: FactValue): string | undefined {
  const year = deemedSaleYear(fact);
  if (year > TAX_YEAR) {
    return `The deemed sale of the acquisition date ${fact.acquisitionDate} belongs to the ${year} return, after 2025.`;
  }
  if (fact.supplemental === undefined && year !== TAX_YEAR) {
    return `The original statement goes with the return that reports the deemed sale (irs-8883-inst-2025::sec::when-and-how-to-file::b01), the ${year} return.`;
  }
  if (fact.supplemental !== undefined && year === TAX_YEAR) {
    return "Part VI is for an increase or decrease after the year in which the sale occurs (irs-8883-inst-2025::sec::supplemental-form-8883::b01); in the year of the deemed sale it is part of line 5d of the original statement.";
  }
  return undefined;
}

const priceInputs = (fact: FactValue): DeemedPriceInputs => ({
  stockPrice: fact.stockPrice,
  costs: fact.acquisitionOrSellingCosts,
  liabilities: fact.targetLiabilities,
  recentlyPurchasedPercent: fact.recentlyPurchasedPercent,
});

/* Line 5d with its cents: ADSP for the old target, AGUB for the new; undefined while the new target's stock answers are missing. */
export function deemedPrice(fact: FactValue): number | undefined {
  if (fact.targetRole === "old_target") return aggregateDeemedSalesPrice(priceInputs(fact));
  const percent = fact.nonrecentlyPurchasedPercent;
  if (percent === undefined) return undefined;
  const basis = percent === 0 ? 0 : fact.nonrecentlyPurchasedBasis;
  if (basis === undefined) return undefined;
  return adjustedGrossedUpBasis({
    ...priceInputs(fact),
    nonrecentlyPurchasedPercent: percent,
    nonrecentlyPurchasedBasis: basis,
  });
}

function partIV(fact: FactValue, price: number | undefined): Form8883Statement["partIV"] {
  const inputs = priceInputs(fact);
  if (price !== undefined) return partIVLines(inputs, price);
  const { line5a, line5b, line5c } = partIVLines(inputs, 0);
  return { line5a, line5b, line5c };
}

export function form8883Statement({ key, value }: Section338AllocationFact): Form8883Statement {
  const price = deemedPrice(value);
  const base = { key, fact: value, partIV: partIV(value, price) };
  const gap = yearGap(value);
  if (gap !== undefined) return { ...base, gap };
  if (price === undefined) return base;
  if (value.supplemental === undefined) {
    const original = partVLines(price, value.fairMarketValues);
    return original === undefined
      ? { ...base, gap: DEEMED_PRICE_BELOW_CLASS_I }
      : { ...base, original };
  }
  const { previouslyReported, reasons } = value.supplemental;
  const supplemental = partVILines(price, previouslyReported, value.fairMarketValues);
  return supplemental === undefined
    ? { ...base, gap: DECREASE_BELOW_ZERO }
    : { ...base, supplemental, reasonRows: reasonRows(reasons) };
}

/* One statement per section 338 fact, in the order recorded, and the malformed keys. */
export function form8883Statements(facts: ReadonlyArray<FactRow>) {
  const { allocations, malformedKeys } = readSection338AllocationFacts(facts);
  return { statements: allocations.map(form8883Statement), malformedKeys };
}
