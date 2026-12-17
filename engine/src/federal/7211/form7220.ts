/*
 * The Form 7220 a Form 7211 facility needs. "If you're claiming the credit and
 * you qualify for an increased credit amount for meeting the prevailing wage
 * and apprenticeship requirements, you must file Form 7220 ... for each
 * qualified facility" (irs-7211-inst-2025::sec::what-s-new::b02); "If you
 * checked box 7c, you must file Form 7220" (irs-7211-inst-2025::sec::line-7::b02).
 * The check itself is the one every credit form shares (7220/creditCheck.ts).
 * While the facility waits for its Form 7220, its copy prints Part I only: all
 * of Part II is blank, base amount included (copies.ts facilityCopy). A
 * declined or mismatched Form 7220 makes line 11, the facility's credit, a gap;
 * lines 1a to 9 still print, figured at the alternative amount.
 */

import type { CleanElectricityFacilityFact } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import {
  form7220CheckFor,
  form7220Inputs,
  type Form7220Check,
  type Form7220Inputs,
} from "../7220/creditCheck.js";
import { ALTERNATIVE_CONSTRUCTION_BEFORE } from "./lines.js";

/* Line 6 of the Form 7220 for a Form 7211 facility (irs-7220-face-2025::sec::face-part-i::b01). */
export const FORM_7220_LINE_6 = "7211";
const CREDIT_FORM = "Form 7211 facility";

/*
 * DECISION (2026-12-16, by the author, 7211-1): a facility that checks 7c and
 * also 7a (under 1 MW) or 7b (construction before January 29, 2023) needs no
 * Form 7220.
 * - Form 7211: "If you checked box 7c, you must file Form 7220 to substantiate
 *   that you meet the prevailing wage requirements and to claim the increased
 *   credit amount" (irs-7211-inst-2025::sec::line-7::b02).
 * - Form 7220: "If you're claiming the increased credit or deduction amounts
 *   and satisfy the BOC or the One Megawatt exception, you're not required to
 *   file Form 7220" (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01).
 * The engine follows Form 7220: box 7a or 7b alone gives the alternative
 * amount, so the 7c answer adds no dollars, and Form 3468 does the same
 * (claimsPwaIncrease, decision 7220-6).
 */
export function claimsPwaIncrease(fact: CleanElectricityFacilityFact): boolean {
  const { prevailingWageAndApprenticeship, netOutputUnder1Mw, constructionBegan } = fact.value;
  return (
    prevailingWageAndApprenticeship &&
    !netOutputUnder1Mw &&
    constructionBegan >= ALTERNATIVE_CONSTRUCTION_BEFORE
  );
}

/* What every facility reads once: the Forms 7220 stated, and the decision whether they file. */
export const form7211PwaInputs = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);

/*
 * The Form 7220 check of one facility: none when it does not claim the
 * increase through box 7c alone; else `wait` (the pwa.facility key) or `gap`.
 */
export function form7220CheckOf(
  fact: CleanElectricityFacilityFact,
  pwa: Form7220Inputs,
): Form7220Check {
  if (!claimsPwaIncrease(fact)) return {};
  return form7220CheckFor(fact.key, FORM_7220_LINE_6, CREDIT_FORM, pwa);
}
