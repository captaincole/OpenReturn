/*
 * Form 8866: look-back interest for property depreciated under the income
 * forecast method (films, sound recordings, copyrights, books, patents) in a
 * recomputation year (irs-8866-inst-2025::sec::purpose-of-form::b01,
 * ::who-must-file::b01, ::recomputation-year::b01). One fact for the whole
 * form: the taxpayer states each prior year's amounts from the depreciation
 * schedule redone with actual income and from that year's return, or from the
 * statement a pass-through entity sends with Schedule K-1
 * (::pass-through-entities::b01, ::line-2::b02). The engine figures the
 * interest. A fact means 2025 is a recomputation year and the look-back
 * applies: the $100,000 basis exception and the 10% exception are Cade's
 * question before he records it.
 */

import type { LookBackEntity } from "./lookBackInterest.js";
import type { RefundAccountType } from "./refundDeposit.js";

type FactRow = { key: string; value: unknown; category: string };

/* One prior year (a calendar year ending December 31). Whole dollars, as stated. */
export interface IncomeForecastPriorYear {
  taxYear: number;
  /*
   * Line 1: taxable income or loss shown on that year's return (or as
   * previously adjusted), before loss carrybacks; line 3 of the most recent
   * earlier Form 8866 when one affects the year (the form face, line 1;
   * irs-8866-inst-2025::sec::line-1::b01).
   */
  taxableIncome: number;
  /*
   * Line 2: depreciation deducted with estimated income less depreciation
   * allowable with actual income, with the other income and expense changes it
   * causes; a net increase to taxable income is positive
   * (irs-8866-inst-2025::sec::line-2::b01).
   */
  incomeAdjustment: number;
  /* Line 4: the year's tax on line 3 at that year's rates, after nonrefundable credits, AMT included (::lines-4-and-5::b01). */
  taxOnAdjustedIncome: number;
  /* Line 5: the tax shown on the return, or line 4 of the most recent earlier Form 8866 (the form face, line 5). */
  taxAsReported: number;
  /*
   * A loss or credit carryback or carryover to or from this year changes because
   * of the look-back, or a carryback refund was allowed for this year's tax. The
   * interest then runs over other periods (::lines-7-and-8::b01, b02).
   */
  carryoverChanged?: boolean;
}

/* The recomputation-year column: line 1 is Form 1040 line 15; the taxpayer states lines 2 and 4. */
export interface IncomeForecastRecomputationYear {
  incomeAdjustment: number;
  taxOnAdjustedIncome: number;
}

export interface IncomeForecastLookBackFactValue {
  recomputationYear: IncomeForecastRecomputationYear;
  /* Oldest first: columns (a), (b), then more Forms 8866. */
  priorYears: IncomeForecastPriorYear[];
  /*
   * Line 2 includes other adjustments the look-back causes (a medical expense
   * floor that moves with AGI): column 2(c) is then left blank (::line-2::b01).
   */
  otherAdjustmentsIncluded?: boolean;
  /* Item C: a pass-through entity that depreciated the property. More than one needs an attached schedule. */
  entities?: LookBackEntity[];
  /*
   * The date the 2025 return is filed and its tax fully paid, YYYY-MM-DD, when
   * before the due date: the interest stops then (::lines-7-and-8::b01). Absent:
   * the due date of the 2025 return.
   */
  filedAndPaidOn?: string;
  /* Lines 9b–9d: the account for a refund of interest (::line-9a::b01). Absent: a check. */
  refundDeposit?: { routingNumber: string; accountNumber: string; accountType: RefundAccountType };
}

export interface IncomeForecastLookBackFact {
  key: string;
  value: IncomeForecastLookBackFactValue;
}

/* Cade records the fact in this category, under this one key. */
export const INCOME_FORECAST_LOOK_BACK_CATEGORY = "other";
export const INCOME_FORECAST_LOOK_BACK_FACT_KEY = "look_back.income_forecast";

/* The income forecast look-back fact, or undefined. The latest row of the key wins (rows are in recorded order). */
export function getIncomeForecastLookBackFact(
  facts: ReadonlyArray<FactRow>,
): IncomeForecastLookBackFact | undefined {
  const rows = facts.filter(
    (row) =>
      row.category === INCOME_FORECAST_LOOK_BACK_CATEGORY &&
      row.key === INCOME_FORECAST_LOOK_BACK_FACT_KEY,
  );
  const row = rows[rows.length - 1];
  return row === undefined
    ? undefined
    : { key: row.key, value: row.value as IncomeForecastLookBackFactValue };
}
