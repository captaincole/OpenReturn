/*
 * Form 8829 Part I: the part of the home used for business (lines 1–7). Each
 * ratio is kept as a decimal with four places, the precision the form prints:
 * 0.1108 prints as 11.08 on line 3 and line 7, and as 1108 after line 6's
 * printed decimal point.
 */

import type { HomeDaycare, HomeOfficeAnswers } from "../../facts/index.js";
import { roundDollars, roundToPlaces } from "../../money.js";

/*
 * Line 3 "as a percentage": the instructions give no rounding rule. The engine
 * keeps two decimal places (11.08%), the precision of the IRS e-file ratio, and
 * lines 13 and 24 multiply by the line as printed.
 */
const PERCENT_SCALE = 10000;
const RATIO_PLACES = 4;

/* irs-8829-inst-2025::sec::line-5::b01: 8,760 hours, or 24 hours for each day the home was available. */
export const HOURS_IN_2025 = 8760;
const HOURS_PER_DAY = 24;

export const SPECIAL_DAYCARE_GAP =
  "Part of the daycare area is used exclusively for business: line 7 is the sum of two percentages with an attached statement (irs-8829-inst-2025::sec::special-computation-for-certain-daycare-facilities::b01), which the engine does not write.";

/* Line 3 as a ratio with four decimal places: 0.1108 prints as 11.08. */
export function businessPercentage(office: HomeOfficeAnswers): number | undefined {
  if (office.homeSquareFeet <= 0) return undefined;
  return (
    roundDollars((office.businessSquareFeet / office.homeSquareFeet) * PERCENT_SCALE) /
    PERCENT_SCALE
  );
}

/* Line 5: 8,760, or 24 hours for each day available when the daycare started or stopped in 2025. */
export function daycareHoursAvailable(daycare: HomeDaycare): number {
  return daycare.daysAvailable === undefined
    ? HOURS_IN_2025
    : HOURS_PER_DAY * daycare.daysAvailable;
}

/* Line 4 divided by line 5, unrounded. */
function hoursRatio(daycare: HomeDaycare): number {
  const line5 = daycareHoursAvailable(daycare);
  return line5 > 0 ? daycare.hoursUsed / line5 : 0;
}

/* Line 6: line 4 divided by line 5, as a decimal with four places (0.3425). */
export function daycareDecimal(daycare: HomeDaycare): number {
  return roundToPlaces(hoursRatio(daycare), RATIO_PLACES);
}

/*
 * DECISION (2026-12-01, by the author, 8829-1): line 7 for a daycare facility
 * multiplies line 3 by the hours ratio of lines 4 and 5 before it is rounded.
 * Form 8829 line 7: "multiply line 6 by line 3 (enter the result as a
 * percentage)". Pub. 587, Example 1 (irs-pub-587-2025::sec::daycare-facility::b04,
 * b05): 50% by 34.25% gives "17.12%", which only the unrounded ratio
 * 3,000 / 8,760 gives (50% of the printed 34.25% is 17.125%, 17.13% rounded).
 * The engine follows the IRS's own worked example of the line.
 */
export function businessUsePercentage(office: HomeOfficeAnswers): number | undefined {
  const line3 = businessPercentage(office);
  if (line3 === undefined || office.daycare === undefined) return line3;
  return roundToPlaces(line3 * hoursRatio(office.daycare), RATIO_PLACES);
}

/* A ratio printed as a percentage with two decimals: 0.1712 is "17.12". */
export function percentText(ratio: number): string {
  const hundredths = roundDollars(ratio * PERCENT_SCALE);
  const fraction = hundredths % 100;
  return `${(hundredths - fraction) / 100}.${String(fraction).padStart(2, "0")}`;
}

/* Line 6 after its printed decimal point: 0.3425 is "3425". */
export function decimalDigits(ratio: number): string {
  return String(roundDollars(ratio * PERCENT_SCALE)).padStart(RATIO_PLACES, "0");
}
