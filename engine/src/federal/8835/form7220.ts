/*
 * The Form 7220 a Form 8835 facility needs. "If you checked box 8c, include
 * ... Form 7220 ... File a separate Form 7220 for each facility you are
 * claiming an increased amount of credit"; "If you're claiming the increased
 * credit amount and checked the 'Yes' box in Part I, question 8a or 8b, you're
 * not required to file Form 7220" (irs-8835-inst-2025::sec::line-8::b02). The
 * check itself is the one every credit form shares (7220/creditCheck.ts).
 * While the facility waits for its Form 7220, its copy prints Part I only: all
 * of Part II is blank, lines 1 to 8 included (copies.ts facilityCopy). A
 * declined or mismatched Form 7220 makes lines 9 to 13 and line 15 a gap;
 * lines 1 to 8 still print.
 */

import type {
  RenewableElectricityFacilityFact,
  RenewableElectricityFacilityFactValue,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  form7220CheckFor,
  form7220Inputs,
  type Form7220Check,
  type Form7220Inputs,
} from "../7220/creditCheck.js";
import { placedInServiceAfter2021, type Lines } from "./lines.js";
import { beganBeforeIncreasedCutoff } from "./partI.js";

/* Line 6 of the Form 7220 for a Form 8835 facility (irs-7220-face-2025::sec::face-part-i::b01). */
export const FORM_7220_LINE_6 = "8835";
const CREDIT_FORM = "Form 8835 facility";

/*
 * Line 9 carries the increase ("multiply the amount on Part II, line 8, by
 * 5.0", irs-8835-inst-2025::sec::line-9-2::b01); lines 10 to 13 are figured
 * from it. Lines 1 to 8 do not read it, so a Form 7220 gap leaves them.
 */
const INCREASED_LINES = ["9", "10", "11", "12", "13"];

/*
 * Box 8c alone: line 8 applies (placed in service after 2021, line-8::b01),
 * the requirements are met, and neither 8a (under 1 MW) nor 8b (construction
 * before January 29, 2023) checks.
 *
 * DECISION (2026-12-16, by the author, 8835-1): a facility placed in service
 * in an earlier year that claims the increase by box 8c alone needs a Form
 * 7220 in 2025 too.
 * - Form 8835: "If you are claiming a credit on Part II, line 9, and the
 *   facility meets the prevailing wage requirements ... you must complete and
 *   attach to your tax return new Form 7220" (irs-8835-inst-2025::sec::what-s-new::b01).
 * - Form 7220: "You must file a separate Form 7220 to report ongoing
 *   compliance with the prevailing wage requirements for alterations or
 *   repairs on facilities placed in service in a prior year that you claimed
 *   the increased credit" (irs-7220-inst-2025::sec::purpose-of-form::b02).
 * Both texts ask for it each year the increase is claimed; Form 7220 line 10
 * answers whether alterations or repairs were done that year.
 */
export function claimsPwaIncrease(value: RenewableElectricityFacilityFactValue): boolean {
  return (
    placedInServiceAfter2021(value.placedInService) &&
    value.meetsPrevailingWageAndApprenticeship === true &&
    value.netOutputUnder1Mw !== true &&
    !beganBeforeIncreasedCutoff(value)
  );
}

/* What every facility reads once: the Forms 7220 stated, and the decision whether they file. */
export const form8835PwaInputs = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);

/* The Form 7220 check of one facility: none when it does not claim the increase by box 8c alone. */
export function form7220CheckOf(
  fact: RenewableElectricityFacilityFact,
  pwa: Form7220Inputs,
): Form7220Check {
  if (!claimsPwaIncrease(fact.value)) return {};
  return form7220CheckFor(fact.key, FORM_7220_LINE_6, CREDIT_FORM, pwa);
}

/* Lines 9 to 13 as the gap; lines 1 to 8 stay. */
export function withIncreaseGap(lines: Lines, reason: string): Lines {
  const gap = unsupported(reason);
  return { ...lines, ...Object.fromEntries(INCREASED_LINES.map((line) => [line, gap])) };
}

/* The keys the waiting copies ask for: the Form 7220 fact, or the facility fact. */
export const waitingKeys = (
  copies: ReadonlyArray<{ key: string; waiting: boolean; missing?: string[] }>,
): string[] => copies.filter((copy) => copy.waiting).flatMap((copy) => copy.missing ?? [copy.key]);
