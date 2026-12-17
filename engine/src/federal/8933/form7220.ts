/*
 * The Form 7220 a facility needs for the increased credit of Part III lines
 * 1i, 2i and 3k. "For each qualified facility for which you produced
 * qualified carbon oxide and are claiming the increase credit amount for
 * meeting the prevailing wage and apprenticeship requirements, you must file a
 * separate Form 7220"
 * (irs-8933-inst-2025::sec::form-7220-prevailing-wage-and-apprenticeship::b01).
 *
 * The beginning-of-construction exception is the form's own: "If construction
 * began on or after January 29, 2023, you must also file Form 7220"
 * (irs-8933-inst-2025::sec::increased-credit-amount-for-facilities::b03), and a
 * facility whose construction began earlier gets the increase without the
 * requirements (::b02), so it needs no Form 7220
 * (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01). The
 * One Megawatt exception is not in section 45Q(h)
 * (usc-26-2025::sec::s45q::h-2-A), so no carbon oxide facility takes it. The
 * claim in each year of the credit period needs that year's Form 7220
 * (irs-7220-inst-2025::sec::purpose-of-form::b02; section 45Q(h)(3)(A)(ii)
 * applies the alteration and repair rule year by year).
 */

import type { CarbonOxideFacilityFact, CarbonOxideFacilityFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import {
  form7220CheckFor,
  form7220Inputs,
  type Form7220Check,
  type Form7220Inputs,
} from "../7220/creditCheck.js";
import { PWA_REQUIRED_FROM } from "./partI.js";
import { AFTER_2022_FROM } from "./rates.js";

/* Form 7220 line 6 for a carbon oxide facility. */
export const FORM_7220_LINE_6 = "8933";

/*
 * Line 33 is Yes because the facility meets the prevailing wage and
 * apprenticeship requirements: placed in service after 2022, construction from
 * January 29, 2023 (partI.ts, meetsIncreasedAmount).
 */
export const claimsPwaIncrease = (facility: CarbonOxideFacilityFactValue): boolean =>
  facility.placedInService >= AFTER_2022_FROM &&
  facility.constructionBegan >= PWA_REQUIRED_FROM &&
  facility.prevailingWageAndApprenticeship === true;

/* The facility's Form 7220 check: empty for a facility that does not claim the increase through the requirements. */
export function form7220CheckOf(
  fact: CarbonOxideFacilityFact,
  inputs: Form7220Inputs,
): Form7220Check {
  if (!claimsPwaIncrease(fact.value)) return {};
  return form7220CheckFor(fact.key, FORM_7220_LINE_6, "Form 8933 facility", inputs);
}

/* The Form 7220 inputs of a return, read once for all of its facilities. */
export const form7220InputsOf = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);
