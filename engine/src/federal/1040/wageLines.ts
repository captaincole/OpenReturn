/*
 * Line 1a's inputs from the Forms W-2 (irs-1040-inst-2025::sec::line-1a::b01):
 * "the total amount from Form(s) W-2, box 1", less the W-2s that are not wages
 * on this line.
 */

import {
  isStatutoryEmployeeW2,
  isW2FactKey,
  OTHER_INCOME_KEYS,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { factsInCategory, num, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1040FilingInfo } from "./filingInfo.js";

function w2Values(inputs: ResolverInputs): W2FactValue[] {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue);
}

/*
 * Box 1 of every W-2 but a statutory employee's: "Statutory employees report
 * the amount shown in box 1 of Form W-2 on a Schedule C"
 * (irs-1040-inst-2025::sec::were-you-a-statutory::b01; the business is
 * facts/kinds/statutoryEmployee.ts). Undefined with no such W-2, so line 1a is
 * blank. Wages a W-2 reports outside the wages category (an inmate's, a
 * household employee's) are read where their own facts are.
 */
export function w2WagesForLine1a(inputs: ResolverInputs): Form1040FilingInfo["w2WagesTotal"] {
  const wages = w2Values(inputs).filter((w2) => !isStatutoryEmployeeW2(w2));
  if (wages.length === 0) return undefined;
  return sum(...wages.map((w2) => w2.box1)) as Form1040FilingInfo["w2WagesTotal"];
}

/*
 * "If you received a pension or an annuity from a nonqualified deferred
 * compensation plan or a nongovernmental section 457 plan and it was reported
 * in box 1 of Form W-2, do not include this amount on Form 1040, line 1a. This
 * amount is reported on Schedule 1, line 8t" (irs-1040-inst-2025::sec::line-1a::b02),
 * and it "may be shown in box 11 of Form W-2" (::line-8t::b01). Box 11 can also
 * be a deferral that became subject to social security and Medicare tax, which
 * is not in box 1, so box 11 alone does not give the amount: a W-2 with box 11
 * above 0 asks how much of box 1 is such a pension (0 when none), and line 1a
 * waits for the answer (Schedule 1 statedLines.ts reads it).
 */
export function line1aQuestions(inputs: ResolverInputs): Record<string, unknown> {
  const box11 = w2Values(inputs).some((w2) => (w2.box11 ?? 0) > 0);
  if (!box11) return {};
  const key = OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1;
  return { [key]: num(inputs, key) };
}

/* Line 1a waits while a W-2's box 11 answer is missing (line1aQuestions). */
export const line1aWaits = (inputs: ResolverInputs): boolean =>
  Object.values(line1aQuestions(inputs)).some((value) => value === undefined);
