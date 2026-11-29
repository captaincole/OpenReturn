import type { InternationalBoycottTaxEffectValue } from "../../facts/kinds/internationalBoycottTaxEffect.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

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

export interface Form5713ScheduleCAnswers {
  key: string;
  value: InternationalBoycottTaxEffectValue;
  benefits: BoycottBenefits;
}

export interface Form5713ScheduleCFilingInfo extends BaseFilingInfo {
  /* Set when the schedule files with a well-formed fact and a Form 5713 report. */
  form5713ScheduleC?: Form5713ScheduleCAnswers;
  /* Why no line can be filled: no fact, a malformed fact, or no Form 5713 report. */
  form5713ScheduleCGap?: string;
}
