/*
 * Form 8829 Part III: the depreciation of an owned home (lines 37–42). The
 * business part of the building is nonresidential real property, 39 years,
 * straight line, mid-month (irs-pub-587-2025::sec::depreciating-your-home::b04).
 */

import type { HomeDepreciation } from "../../facts/index.js";
import { roundDollars } from "../../money.js";

const TAX_YEAR = 2025;

/*
 * Line 41, in thousandths of a percent (2461 is 2.461%).
 * irs-8829-inst-2025::sec::line-41::b01: first used for business in 2025, by
 * month; "after May 12, 1993, and before 2025 ... 2.564%".
 */
const FIRST_YEAR_RATE_BY_MONTH = [
  2461, 2247, 2033, 1819, 1605, 1391, 1177, 963, 749, 535, 321, 107,
] as const;
const LATER_YEAR_RATE = 2564;
const THOUSANDTHS_PER_PERCENT = 1000;
const PERCENT = 100;
/* Before 1994 the line 41 percentage is Pub. 946's or Pub. 534's (a May 12, 1993 date and a binding-contract case). */
const FIRST_YEAR_OF_TABLE = 1994;

export const EARLY_USE_GAP =
  "The home was first used for business before 1994: line 41 is a percentage from Pub. 946 or Pub. 534 (irs-8829-inst-2025::sec::line-41::b01), which the engine does not hold.";
export const STOPPED_USE_GAP =
  "The business use of the home stopped before the end of 2025: line 41 is Pub. 946's percentage adjusted for a disposition (irs-8829-inst-2025::sec::line-41::b01), which the engine does not figure.";
export const IMPROVEMENTS_GAP =
  "Additions or improvements were placed in service after the first business use: line 42 adds their depreciation with an attached statement (irs-8829-inst-2025::sec::line-42::b01, b02), which the engine does not write.";
export const FUTURE_USE_GAP =
  "The first business use is after 2025: the home has no 2025 depreciation, so the answer needs checking.";
export const FIRST_USE_2025_GAP =
  "The home was first used for business in 2025: Form 4562 line 19j must also show lines 40 and 42 (irs-8829-inst-2025::sec::line-42::b02), and the engine's Form 4562 does not take a home office.";

/* Why Part III cannot be figured, or undefined. */
export function depreciationGap(home: HomeDepreciation): string | undefined {
  if (home.firstUsedYear < FIRST_YEAR_OF_TABLE) return EARLY_USE_GAP;
  if (home.firstUsedYear > TAX_YEAR) return FUTURE_USE_GAP;
  if (home.stoppedBeforeYearEnd) return STOPPED_USE_GAP;
  if (home.improvementsAfterFirstUse) return IMPROVEMENTS_GAP;
  return undefined;
}

/* Line 41 in thousandths of a percent, for a home depreciationGap leaves. */
export function line41Thousandths(home: HomeDepreciation): number {
  if (home.firstUsedYear < TAX_YEAR) return LATER_YEAR_RATE;
  return FIRST_YEAR_RATE_BY_MONTH[home.firstUsedMonth - 1];
}

/* Line 41 as printed: 2564 is "2.564". */
export function line41Text(thousandths: number): string {
  const fraction = thousandths % THOUSANDTHS_PER_PERCENT;
  const whole = (thousandths - fraction) / THOUSANDTHS_PER_PERCENT;
  return `${whole}.${String(fraction).padStart(3, "0")}`;
}

export interface PartIII {
  line37: number;
  line38: number;
  line39: number;
  line40: number;
  /* In thousandths of a percent. */
  line41: number;
  line42: number;
}

/* Lines 37–42; line7 is the business percentage as a ratio. */
export function partIII(home: HomeDepreciation, line7: number): PartIII {
  const line37 = roundDollars(home.basisOrValue);
  const line38 = roundDollars(home.landValue);
  const line39 = line37 - line38;
  const line40 = roundDollars(line39 * line7);
  const line41 = line41Thousandths(home);
  const line42 = roundDollars((line40 * line41) / THOUSANDTHS_PER_PERCENT / PERCENT);
  return { line37, line38, line39, line40, line41, line42 };
}
