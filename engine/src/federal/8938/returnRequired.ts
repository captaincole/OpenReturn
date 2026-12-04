/*
 * "Exception if no income tax return required. If you do not have to file an
 * income tax return for the tax year, you do not have to file Form 8938, even
 * if the value of your specified foreign financial assets is more than the
 * appropriate reporting threshold" (irs-8938-inst-2025::sec::who-must-file::b01;
 * 26 CFR 1.6038D-2(a)(7)). A Form 1040 filed only to claim withheld tax is
 * filed, not required, so decisions.scope.must_file_federal does not answer it.
 *
 * Required: the stated answer, or the facts show gross income at least the
 * highest Chart A amount for the filing status (irs-1040-inst-2025::sec::chart-a-for-most-people::b01,
 * "65 or older" included, so no age is needed). The facts read are the parts
 * of gross income that are never less than their amount on the return: Form
 * W-2 box 1, and Form 1099-INT boxes 1 and 3 and 1099-DIV box 1a in U.S.
 * dollars. Anything else is asked.
 */

import { FOREIGN_ASSET_KEYS, isDividendFactKey, isInterestFactKey } from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  sumW2Box,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { FilingStatus } from "../../values.js";

/* Chart A, the highest amount of each filing status (both spouses 65 or older). */
const CHART_A_HIGHEST: Record<FilingStatus, number> = {
  single: 17750,
  married_filing_jointly: 34700,
  married_filing_separately: 5,
  head_of_household: 25625,
  qualifying_surviving_spouse: 33100,
};
const CHART_A_ANY_STATUS = 34700;

export type ReturnRequired = "required" | "not_required" | "unknown";

/* The U.S.-dollar interest and dividends of the investment income facts. */
function interestAndDividends(inputs: ResolverInputs): number {
  const rows = factsInCategory(inputs, "investment_income")
    .filter((row) => isInterestFactKey(row.key) || isDividendFactKey(row.key))
    .map((row) => row.value as Record<string, unknown> | null)
    .filter((value) => value !== null && value.foreignCurrency === undefined);
  return sum(...rows.flatMap((value) => [value?.box1, value?.box3, value?.box1a]));
}

export function incomeTaxReturnRequired(inputs: ResolverInputs): ReturnRequired {
  if (inputs.decisionByKey.get("decisions.scope.must_file_federal") === false) {
    return "not_required";
  }
  const stated = inputs.factByKey.get(FOREIGN_ASSET_KEYS.incomeTaxReturnRequired);
  if (typeof stated === "boolean") return stated ? "required" : "not_required";
  const status = filingStatusOf(inputs);
  const chartA = status === undefined ? CHART_A_ANY_STATUS : CHART_A_HIGHEST[status];
  const grossIncome = sum(sumW2Box(inputs, "box1"), interestAndDividends(inputs));
  return grossIncome >= chartA ? "required" : "unknown";
}
