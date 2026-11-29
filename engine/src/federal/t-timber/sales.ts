/*
 * Part III, Profit or Loss From Land and Timber Sales: one disposition of
 * timber, a timber-cutting contract or forest land in 2025, "whether taxable
 * or not" (irs-t-timber-inst-2025::sec::part-iii::b01).
 */

import type { TimberSaleFactValue } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { basisRows, PART_III_CAPACITY, type BasisRows, type RateOf } from "./basisRows.js";

/* "Report each sale involving total consideration of $10,000 or more" (part-iii::b01). */
export const SEPARATE_SALE_THRESHOLD = 10_000;

export interface SaleLines {
  account: string;
  location?: string;
  purchaser?: string;
  dateOfSale?: string;
  line4a?: number;
  line4b?: number;
  line4c?: number;
  line5a?: number;
  /* Line 5b: the explanation, or a pay-as-cut sale's provisions. */
  explanation: string[];
  /* Line 6; blank for a pay-as-cut sale. */
  line6?: number;
  rows: BasisRows;
  timberEstimateDetails: string[];
  line7i?: number;
  line8: number;
}

const MISSING_DETAILS =
  "A sale with total consideration of $10,000 or more is reported on its own, with its location (line 2), its purchaser (line 3a) and its date (line 3b) (irs-t-timber-inst-2025::sec::part-iii::b01); the fact leaves one out.";

/*
 * DECISION (2026-11-29, by the author, t-timber-1): line 8 of a pay-as-cut sale.
 * The instructions: "complete lines 4, 7, and 8, only ... Instead of completing
 * lines 5a, 5b, and 6, briefly state the provisions"
 * (irs-t-timber-inst-2025::sec::part-iii::b02). The face: line 8 "Subtract the
 * sum of lines 7h and 7i from line 6" (irs-t-timber-face-2025::sec::face-part-iii::b02).
 * The engine leaves line 6 blank and takes line 8 from lines 4a to 4c: line 4
 * holds what line 6 would add, because line 5a stays blank.
 */
/* One sale's Part III, or why it cannot be figured. */
export function saleLines(value: TimberSaleFactValue, rateOf: RateOf): SaleLines | string {
  const line4a = roundDollars(value.received?.cash);
  const line4b = roundDollars(value.received?.interestBearingNotes);
  const line4c = roundDollars(value.received?.nonInterestBearingNotes);
  const payAsCut = value.payAsCutProvisions !== undefined;
  const line5a = payAsCut ? undefined : roundDollars(value.otherConsideration);
  // Line 6: "Add lines 4a, 4b, 4c, and 5a."
  const received = sum(line4a, line4b, line4c, line5a);
  if (
    received >= SEPARATE_SALE_THRESHOLD &&
    (!value.location || !value.purchaser || !value.dateOfSale)
  ) {
    return MISSING_DETAILS;
  }
  const rows = basisRows(value.basis, PART_III_CAPACITY, rateOf);
  if ("gap" in rows) return rows.gap;
  const line7i = roundDollars(value.directSaleExpenses);
  return {
    account: value.account,
    location: value.location,
    purchaser: value.purchaser,
    dateOfSale: value.dateOfSale,
    line4a,
    line4b,
    line4c,
    line5a,
    explanation: (payAsCut ? value.payAsCutProvisions : value.otherConsiderationExplanation) ?? [],
    // A pay-as-cut sale completes "lines 4, 7, and 8, only" (part-iii::b02).
    line6: payAsCut ? undefined : received,
    rows,
    timberEstimateDetails: value.timberEstimateDetails ?? [],
    line7i,
    // Line 8: "Subtract the sum of lines 7h and 7i from line 6" (lines 4a-4c with no line 6).
    line8: received - rows.total - (line7i ?? 0),
  };
}

/* The merchantable timber rows of the sales that came from a timber account: part of Part II line 11. */
export function soldFrom(accountSlug: string, sales: ReadonlyArray<TimberSaleFactValue>): number {
  return sum(
    ...sales
      .flatMap((sale) => sale.basis.merchantableTimber ?? [])
      .filter((row) => row.timberAccount === accountSlug)
      .map((row) => row.quantity),
  );
}
