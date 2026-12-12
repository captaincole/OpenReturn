/*
 * California's limits on gifts to charity, for Schedule CA (540) line 12
 * column B on a return with FTB 3503's property. "California limits the
 * amount of your deduction to 50% of your federal AGI. Figure the difference
 * between the amount allowed using federal law and the amount allowed using
 * California law", and "California law limits the amount of qualified
 * conservation contribution deductions to no more than 30% of federal AGI"
 * (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01).
 * The FTB 3503 credit "is in lieu of any other state tax credit or deduction
 * ... for the contributed property" (ca-3503-form-2025::sec::d-limitations::b03;
 * ca-rtc-2025::sec::s17053.30::e), so California's worksheet leaves it out.
 *
 * California's amount is Pub. 526 Worksheet 2 (federal/schedule-a/giftLimits.ts)
 * run on the same gifts with three changes:
 * - the FTB 3503 property comes off the line its federal deduction is on;
 * - cash to 50% limit organizations is limited to 50% of AGI, not 60%;
 * - a qualified conservation contribution joins the capital gain property
 *   given to 50% limit organizations (Worksheet 2 line 8), whose limit is
 *   30% (usc-26-2025::sec::s170::b-1-C-i): R&TC 17250.1(c) keeps the
 *   section 170(b)(1)(E) rule ended (ca-rtc-2025::sec::s17250.1::c).
 * Pure functions.
 */

import type { AllowedGifts, GiftsByLimit } from "../../../federal/schedule-a/giftLimits.js";
import { pub526Worksheet2 } from "../../../federal/schedule-a/giftLimits.js";
import { atLeast } from "../../../money.js";

/* "California limits the amount of your deduction to 50% of your federal AGI" (::line-11-gifts-by-cash-or-check::b01). */
export const CALIFORNIA_CASH_LIMIT_RATE = 0.5;

/*
 * California's limit on conservation contributions, 30% of federal AGI
 * (::line-12-other-than-by-cash-or-check::b01): the worksheet applies it
 * through line 8. The military pay refiguring reads it as a test
 * (tribalExemption.ts).
 */
export const CALIFORNIA_CONSERVATION_LIMIT_RATE = 0.3;

/* One FTB 3503 property: its federal deduction and the worksheet line it is on. */
export interface PropertyOffLine {
  line: keyof GiftsByLimit;
  amount: number;
}

/* The gifts as California limits them: the property off its line, the easements on line 8. */
export function californiaGifts(
  gifts: GiftsByLimit,
  properties: ReadonlyArray<PropertyOffLine>,
): GiftsByLimit {
  const left = { ...gifts };
  for (const property of properties) {
    left[property.line] = atLeast(0, left[property.line] - property.amount);
  }
  return {
    ...left,
    capitalGainFifty: left.capitalGainFifty + left.conservation,
    conservation: 0,
  };
}

/* California's Worksheet 2 result, unrounded. */
export function californiaAllowedGifts(
  gifts: GiftsByLimit,
  properties: ReadonlyArray<PropertyOffLine>,
  agi: number,
): AllowedGifts {
  return pub526Worksheet2(californiaGifts(gifts, properties), agi, CALIFORNIA_CASH_LIMIT_RATE);
}
