/*
 * The limits on gifts to charity by percentage of AGI: Pub. 526 Worksheet 2,
 * "Applying the Deduction Limits" (irs-pub-526-2025::sec::worksheet-2-applying-the-deduction-limits::b01–b11),
 * which applies the steps of irs-pub-526-2025::sec::how-to-figure-your-deduction-when::b01–b02.
 * The statute sets the same limits (usc-26-2025::sec::s170::b-1-A-cont 50%,
 * ::b-1-B 30%, ::b-1-C-i 30% for capital gain property, ::b-1-D-i 20%,
 * ::b-1-G-i 60% for cash). Pure functions.
 *
 * "If your total contributions for the year are 20% or less of your AGI ...
 * The remaining limits discussed in this section don't apply to you"
 * (irs-pub-526-2025::sec::limits-on-deductions::b01): no gift is limited then.
 * Worksheet 2 is not for a carryover from an earlier year (::b01 "Caution");
 * the caller treats that case.
 */

import { atLeast } from "../../money.js";
import { cashCharityDeduction60 } from "./medicalCharityCore.js";

export const NO_LIMIT_SHARE = 0.2;
const SIXTY = 0.6;
const FIFTY = 0.5;
const THIRTY = 0.3;
const TWENTY = 0.2;

/* The year's gifts by the worksheet's lines 2 and 4 to 10 (step 2), each the amount deducted before the limits. */
export interface GiftsByLimit {
  /* Line 2: qualified conservation contributions (the 100% limit of a qualified farmer is not here). */
  conservation: number;
  /* Lines 4 and 6: capital gain property to an organization that is not a 50% limit organization, or "for the use of" one. */
  capitalGainOther: number;
  /* Lines 5 and 7, cash part: cash to such an organization. */
  cashOther: number;
  /* Lines 5 and 7, noncash part: other property to such an organization. */
  noncashOther: number;
  /* Line 8: capital gain property to 50% limit organizations, deducted at FMV. */
  capitalGainFifty: number;
  /* Line 9: other noncash gifts to 50% limit organizations (and capital gain property whose FMV was reduced). */
  noncashFifty: number;
  /* Line 10: cash to 50% limit organizations. */
  cashFifty: number;
}

export interface AllowedGifts {
  /* Schedule A line 11: lines 13 and the cash part of line 24. */
  cash: number;
  /* Schedule A line 12: lines 17, 30, 40, 45 and the noncash part of line 24. */
  noncash: number;
}

/* No limit applies: the gifts are 20% of AGI or less. */
export const underEveryLimit = (total: number, agi: number): boolean =>
  total <= agi * NO_LIMIT_SHARE;

/* Lines 12 to 17: cash at 60% (or the rate given), then noncash at 50% less the cash allowed. */
function fiftyPercentOrganizations(gifts: GiftsByLimit, agi: number, cashRate: number) {
  const line13 =
    cashRate === SIXTY
      ? cashCharityDeduction60(gifts.cashFifty, agi)
      : Math.min(atLeast(0, gifts.cashFifty), agi * cashRate);
  const line16 = atLeast(0, agi * FIFTY - line13);
  const line17 = Math.min(atLeast(0, gifts.noncashFifty), line16);
  return { line13, line17 };
}

/* Lines 19 to 24: gifts other than capital gain property to other organizations. */
function thirtyPercentOther(gifts: GiftsByLimit, agi: number): number {
  const line20 = gifts.capitalGainFifty + gifts.noncashFifty + gifts.cashFifty;
  const line21 = atLeast(0, agi * FIFTY - line20);
  const line23 = gifts.cashOther + gifts.noncashOther;
  return Math.min(line21, agi * THIRTY, line23);
}

/* Lines 26 to 30: capital gain property to 50% limit organizations. */
function thirtyPercentCapitalGain(gifts: GiftsByLimit, agi: number): number {
  const line28 = atLeast(0, agi * FIFTY - (gifts.noncashFifty + gifts.cashFifty));
  return Math.min(gifts.capitalGainFifty, line28, agi * THIRTY);
}

interface Allowed {
  line13: number;
  line17: number;
  line24: number;
  line30: number;
}

/* Lines 32 to 40: capital gain property to other organizations, at 20%. */
function twentyPercent(gifts: GiftsByLimit, agi: number, allowed: Allowed): number {
  const line34 = atLeast(
    0,
    agi * FIFTY - (allowed.line13 + allowed.line17 + allowed.line24 + allowed.line30),
  );
  const line36 = atLeast(0, agi * THIRTY - allowed.line24);
  const line37 = atLeast(0, agi * THIRTY - allowed.line30);
  return Math.min(line34, line36, line37, agi * TWENTY, gifts.capitalGainOther);
}

/* Lines 42 to 45: qualified conservation contributions, at 50% less every other gift allowed. */
function conservation(gifts: GiftsByLimit, agi: number, allowedBefore: number): number {
  return Math.min(gifts.conservation, atLeast(0, agi * FIFTY - allowedBefore));
}

/*
 * Worksheet 2 line 52, split between Schedule A lines 11 and 12. Line 24
 * holds cash and noncash gifts together; the worksheet does not order them,
 * so cash takes it first (QUESTIONS.md). Unrounded. `cashRate` is line 13's
 * limit on cash to 50% limit organizations: 60% federally; California's
 * Schedule CA (540) worksheet passes its own (schedule-ca/californiaGiftLimits.ts).
 * Step 3 ("if any result is zero or less, enter -0-") floors negative AGI at 0.
 */
export function pub526Worksheet2(gifts: GiftsByLimit, agi: number, cashRate = SIXTY): AllowedGifts {
  const positiveAgi = atLeast(0, agi);
  const { line13, line17 } = fiftyPercentOrganizations(gifts, positiveAgi, cashRate);
  const line24 = thirtyPercentOther(gifts, positiveAgi);
  const line30 = thirtyPercentCapitalGain(gifts, positiveAgi);
  const line40 = twentyPercent(gifts, positiveAgi, { line13, line17, line24, line30 });
  const line45 = conservation(gifts, positiveAgi, line13 + line17 + line24 + line30 + line40);
  const cashOfLine24 = Math.min(line24, gifts.cashOther);
  return {
    cash: line13 + cashOfLine24,
    noncash: line17 + (line24 - cashOfLine24) + line30 + line40 + line45,
  };
}
