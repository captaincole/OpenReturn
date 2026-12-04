/*
 * The inputs of Form 540 line 63's other taxes beyond the forms it reads:
 * the additional tax on income under a plan that fails section 409A ("NQDC")
 * and the interest on deferred tax of installment obligations ("IRC Section
 * 453A interest") (ca-540-inst-2025::sec::line-63-other-taxes-and-credit-recapture::b01).
 * resolve540ReturnInfo (answers.ts) adds them to the filing info.
 */

import { underpaymentRateOn } from "../../../data/underpaymentRates.js";
import {
  CA_OTHER_TAX_KEYS,
  readAdditionalTaxAnswers,
  type DeferredTaxObligation,
} from "../../../facts/index.js";
import { DECEMBER_2025, interestOnDeferredTax } from "../../../federal/schedule-2/lines.js";
import { section409AIncome } from "../../../federal/schedule-2/resolveInfo.js";
import type { PartAmount } from "../../../lineAmount.js";
import { roundDollars, sum } from "../../../money.js";
import { num, type ResolverInputs } from "../../../resolverInputs.js";

/*
 * "By substituting the phrase “five percent” in lieu of the phrase “20
 * percent” in Section 409A(a)(1)(B)(i)(II)" (ca-rtc-2025::sec::s17508.2::a).
 */
export const CA_SECTION_409A_RATE = 0.05;

/*
 * Section 453A(c)(3)(B) "modified to refer to the maximum rate of tax imposed
 * under Section 17041" (ca-rtc-2025::sec::s17560::e): 12.3%, the top rate of
 * each 2025 rate schedule (data/caRateSchedule.ts). California has no lower
 * rate for capital gain, so both kinds of gain use it.
 */
export const CA_MAXIMUM_RATE_2025 = 0.123;

export interface Form540OtherTaxInputs {
  /* W-2 box 12 code Z and Form 1099-MISC box 15, cents kept; undefined with none. */
  section409AIncome?: number;
  /* The stated California interest on it (facts/kinds/caOtherTaxes.ts). */
  section409AInterest?: number;
  /* The stated section 453A obligations (additional_taxes.section_453a_obligations). */
  deferredTaxObligations?: readonly DeferredTaxObligation[];
  /* The federal return states section 453(l)(3) interest (Schedule 2 line 14) above 0. */
  hasResidentialLotInterest?: boolean;
  /* The stated California section 453(l)(3) interest (facts/kinds/caOtherTaxes.ts). */
  section453LInterest?: number;
}

/* The federal section 453(l)(3) interest is above 0: California's is asked. */
export const hasResidentialLotInterest = (inputs: ResolverInputs): boolean =>
  (readAdditionalTaxAnswers(inputs.facts).residentialLotInterest ?? 0) > 0;

export function form540OtherTaxInputs(inputs: ResolverInputs): {
  otherTaxes: Form540OtherTaxInputs;
  asked: Record<string, unknown>;
} {
  const income = section409AIncome(inputs);
  const interest = num(inputs, CA_OTHER_TAX_KEYS.section409AInterest);
  const obligations = readAdditionalTaxAnswers(inputs.facts).deferredTaxObligations;
  const residentialLots = hasResidentialLotInterest(inputs);
  const lotInterest = num(inputs, CA_OTHER_TAX_KEYS.section453LInterest);
  return {
    otherTaxes: {
      section409AIncome: income.length > 0 ? sum(...income) : undefined,
      section409AInterest: interest,
      deferredTaxObligations:
        obligations !== undefined && obligations.length > 0 ? obligations : undefined,
      hasResidentialLotInterest: residentialLots,
      section453LInterest: lotInterest,
    },
    // Each interest is asked when its federal amount is there; 0 is an answer.
    asked: {
      ...(income.length > 0 ? { [CA_OTHER_TAX_KEYS.section409AInterest]: interest } : {}),
      ...(residentialLots ? { [CA_OTHER_TAX_KEYS.section453LInterest]: lotInterest } : {}),
    },
  };
}

/*
 * NQDC: "an additional 5% tax of the amount required to be included in income
 * plus interest" (ca-540-inst-2025::sec::line-63-other-taxes-and-credit-recapture::b01).
 * "none" with no such income; blank while the interest is not stated.
 */
export function nqdcTax(found: Form540OtherTaxInputs | undefined): PartAmount {
  const income = found?.section409AIncome;
  if (income === undefined || income === 0) return "none";
  const interest = found?.section409AInterest;
  if (interest === undefined) return undefined;
  return roundDollars(income * CA_SECTION_409A_RATE + interest);
}

/*
 * IRC Section 453A interest: "the tax imposed by Section 17041 or 17048 for
 * the taxable year shall be increased by the amount of interest determined in
 * the manner provided under Section 453A(c)(2)" (ca-rtc-2025::sec::s17560::e):
 * deferred tax liability (at 12.3%) times the applicable percentage times the
 * section 6621(a)(2) underpayment rate for December 2025 (QUESTIONS.md). Each
 * obligation's interest keeps its cents; the total is rounded. "none" when
 * there is no interest.
 */
export function installmentInterest(found: Form540OtherTaxInputs | undefined): PartAmount {
  const obligations = found?.deferredTaxObligations ?? [];
  const underpaymentRate = underpaymentRateOn(DECEMBER_2025) ?? 0;
  const interests = obligations.map((obligation) =>
    interestOnDeferredTax({
      unrecognizedGain: obligation.unrecognizedGain,
      maximumRate: CA_MAXIMUM_RATE_2025,
      yearOfSaleFaceAmount: obligation.yearOfSaleFaceAmount,
      underpaymentRate,
    }),
  );
  const total = roundDollars(sum(...interests));
  return total > 0 ? total : "none";
}

/*
 * IRC Section 453 interest on a timeshare or residential lot's payments: the
 * stated California amount (ca-rtc-2025::sec::s17560::d;
 * ca-3805e-inst-2025::sec::how-to-report-the-interest::b01). "none" when the
 * federal return has none; blank while it is not stated.
 */
export function residentialLotInterest(found: Form540OtherTaxInputs | undefined): PartAmount {
  if (found?.hasResidentialLotInterest !== true) return "none";
  const interest = found.section453LInterest;
  if (interest === undefined) return undefined;
  return interest > 0 ? roundDollars(interest) : "none";
}
