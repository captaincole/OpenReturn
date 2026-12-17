/*
 * The Form 7220 a Part II facility needs for the increased credit on line 11.
 * "If you are claiming a credit in Part II ... section 45U, line 11, you must
 * complete Form 7220 and attach it to your tax return"
 * (irs-7213-inst-2025::sec::form-7220-prevailing-wage-and-apprenticeship::b01);
 * "You must complete Forms 7213 and 7220 and attach both forms ... to claim
 * the increased credit amount" (irs-7213-inst-2025::sec::line-11::b01).
 *
 * Neither exception of Form 7220 applies. The section 45U requirement covers
 * only "the alteration or repair of such facility" (usc-26-2025::sec::s45u::d-2;
 * "There are no prevailing wage requirements during the construction of the
 * facility", irs-7220-inst-2025::sec::prevailing-wage-requirements::b01), and
 * section 45U(d) has neither the beginning-of-construction rule nor the One
 * Megawatt rule that irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01
 * points to. A Part II facility was placed in service before August 16, 2022,
 * so each year's claim is the yearly Form 7220 of
 * irs-7220-inst-2025::sec::purpose-of-form::b02.
 */

import type { NuclearFacilityFact } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import {
  form7220CheckFor,
  form7220Inputs,
  type Form7220Check,
  type Form7220Inputs,
} from "../7220/creditCheck.js";

/* Form 7220 line 6 for a Part II facility. */
export const FORM_7220_LINE_6 = "7213_part_ii";

/* Line 11 multiplies line 10 by 5: a Part II facility with the prevailing wage answer Yes. */
export const claimsPwaIncrease = (fact: NuclearFacilityFact): boolean =>
  fact.value.credit.section === "45U" && fact.value.credit.prevailingWage;

/* The facility's Form 7220 check: empty for a facility that does not claim the increase. */
export function form7220CheckOf(fact: NuclearFacilityFact, inputs: Form7220Inputs): Form7220Check {
  if (!claimsPwaIncrease(fact)) return {};
  return form7220CheckFor(fact.key, FORM_7220_LINE_6, "Form 7213 facility", inputs);
}

/* The Form 7220 inputs of a return, read once for all of its facilities. */
export const form7220InputsOf = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);
