/*
 * Form 8960's resolver: who files, the answers it asks for, and what its
 * lines read. Moved here from filingInfoResolvers.ts, which re-exports it for
 * Schedule 2.
 */

import { NET_INVESTMENT_INCOME_KEYS } from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { receivedOnReturn } from "../passThrough/receipts.js";
import { resolveScheduleAInfo } from "../schedule-a/resolveInfo.js";
import { resolveScheduleEInfo } from "../schedule-e/resolveInfo.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { NIIT_THRESHOLDS } from "./lines.js";
import {
  investmentSignals,
  magiUpperBound,
  missingBasisGain,
  tradeOrBusinessAnswersMissing,
} from "./mustFile.js";
import {
  form8960StatedAnswers,
  hasNonqualifiedAnnuity,
  mustFileThreshold,
  statedAnswersMissing,
} from "./statedAnswers.js";

const ALLOCABLE_TAX_KEY = "state_local_tax.allocable_to_investment_income";

/*
 * irs-8960-inst-2025::sec::who-must-file::b01 and application-to-individuals::b01:
 * MAGI over the filing-status threshold, with investment income (investmentSignals).
 * MAGI is an upper bound from facts (magiUpperBound), so a missed 8960 needs income
 * with no facts; set decisions.scope.must_file_8960 for that case. While a
 * sale's missing basis decides the test (the bound is over the threshold only
 * with that sale's gain), the answer waits, as the sale on Form 8949 does.
 */
function form8960Resolution(inputs: ResolverInputs) {
  const status = filingStatusOf(inputs);
  // Lines 3, 5c, 7, 9c, 13 and the election boxes (statedAnswers.ts).
  const stated = form8960StatedAnswers(inputs);
  const threshold = mustFileThreshold(status, stated);
  // With no filing status yet, count a spouse's income too, and test the lowest threshold.
  const joint = status === undefined || status === "married_filing_jointly";
  const { hasInvestment: hasSignal, ...signals } = investmentSignals(inputs, joint);
  const hasInvestment = hasSignal || hasNonqualifiedAnnuity(stated);
  const magi = magiUpperBound(inputs, joint);
  const underEvery = magi <= Math.min(...Object.values(NIIT_THRESHOLDS));
  const basisDecides =
    threshold !== undefined && magi > threshold && magi - missingBasisGain(inputs) <= threshold;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8960",
    fallbacks:
      (threshold === undefined || basisDecides) && hasInvestment && !underEvery
        ? []
        : [
            {
              rule: `fallback: investment income present (${hasInvestment}) and MAGI (upper bound) $${magi} > $${threshold ?? "?"}`,
              value: hasInvestment && threshold !== undefined && magi > threshold,
            },
          ],
  });
  return { resolution, stated, signals };
}

export function resolve8960Info(inputs: ResolverInputs): Form8960FilingInfo {
  const { resolution, stated, signals } = form8960Resolution(inputs);
  const files = resolution.value === true;
  // Line 9b (…::sec::line-9b-state-local-and-foreign-income-tax::b02): the taxpayer's allocation.
  const allocableTax = num(inputs, ALLOCABLE_TAX_KEY);
  const itemizes = resolveScheduleAInfo(inputs).mustFile?.["schedule-a"]?.value === true;
  // Line 4b reads Schedule E's lines, so only while Schedule E files.
  const scheduleE = resolveScheduleEInfo(inputs);
  const rentalProperties =
    scheduleE.mustFile?.["schedule-e"]?.value === true ? scheduleE.rentalProperties : undefined;
  const openAnswers = files ? tradeOrBusinessAnswersMissing(inputs, rentalProperties) : [];
  return {
    mustFile: { "form-8960": resolution },
    missingInputs: {
      "form-8960": [
        ...(files && itemizes ? missingInputs({ [ALLOCABLE_TAX_KEY]: allocableTax }) : []),
        ...openAnswers,
        ...(files ? statedAnswersMissing(inputs, stated) : []),
      ],
    },
    ...stated,
    // Line 4b's scheduleCNonpassive; line 5b's nonpassiveBusinessKeys and capitalLossCarriedIn.
    ...signals,
    rentalProperties,
    stateLocalTaxAllocableToInvestmentIncome: allocableTax,
    // Line 10 (…::sec::line-10-additional-modifications::b01): optional, recorded only when stated.
    additionalModifications: num(inputs, NET_INVESTMENT_INCOME_KEYS.additionalModifications),
    passThroughBusiness: receivedOnReturn(inputs, "schedule_e_part_ii"),
    passThroughNetInvestmentAdjustment: receivedOnReturn(inputs, "form_8960_line_7"),
  };
}
