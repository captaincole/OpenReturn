import type { InternationalBoycottMethod } from "../../facts/kinds/internationalBoycottMethod.js";
import type { InternationalBoycottTaxEffectValue } from "../../facts/kinds/internationalBoycottTaxEffect.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Unsupported } from "../../types.js";
import type { ScheduleBColumnTotals } from "../5713-schedule-b/totals.js";

/*
 * The tax benefits a boycott can cost an individual, each the Form 5713 line 7
 * answer that opens its line of the schedule (irs-5713-schc-form-2025::sec::face-page-1::b01–b04).
 * Undefined while the answer waits; a string is the reason it is a gap.
 */
export interface BoycottBenefits {
  /* Line 2: line 7d, the return claims the foreign tax credit (Form 1116 or the election). */
  foreignTaxCredit: boolean;
  /* Line 3: line 7b, a controlled foreign corporation. */
  controlledForeignCorporation: boolean | undefined;
  /* Line 4: line 7c, IC-DISC stock; the line 4a(1) amount is Form 5713 line 6c's. */
  icDisc: boolean | undefined;
  icDiscDeferralShare: number | undefined;
  /* Line 6: line 7j, an extraterritorial income exclusion on Form 8873. */
  extraterritorial: boolean | string | undefined;
}

/* What the lines read: the family's results (family.ts), the stated answers and the benefits. */
export interface Form5713ScheduleCAnswers {
  /* Line 1: the method fact, international_boycott.loss_method. */
  method?: InternationalBoycottMethod;
  /* Schedule A line 3, every copy added; a string is the gap's reason; undefined while it waits. */
  factor: number | string | undefined;
  /* Schedule B line o, every copy added; a string is the gap's reason; undefined while it waits. */
  totals: ScheduleBColumnTotals | string | undefined;
  /* The tax-effect fact: the line 3a shares and the split by category; empty when not recorded. */
  taxEffect: InternationalBoycottTaxEffectValue;
  benefits: BoycottBenefits;
}

export interface Form5713ScheduleCFilingInfo extends BaseFilingInfo {
  /* Set when the schedule files with a Form 5713 report that shows an agreement. */
  form5713ScheduleC?: Form5713ScheduleCAnswers;
  /* Why no line can be filled: no Form 5713 report, no agreement, or a malformed tax-effect fact. */
  form5713ScheduleCGap?: string;
  /* Guard for Form 1040 line 3b when Schedule C reports or waits for IC-DISC boycott deemed dividends (5713-schedule-c-F4). */
  icDiscBoycottDividendGap?: Unsupported;
}
