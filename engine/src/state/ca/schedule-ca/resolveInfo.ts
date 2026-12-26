/*
 * Schedule CA (540)'s resolver: who files, the answers it asks for, and the
 * California adjustments the taxpayer states.
 */

import { CA_MISC_DEDUCTION_KEYS, caScheduleCaAdditionKey } from "../../../facts/index.js";
import { resolveScheduleAInfo } from "../../../federal/schedule-a/resolveInfo.js";
import {
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { files540TwoEZ } from "../540-2ez/mustFile.js";
import { resolveActivityAdjustments } from "./activities.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { hsaEarningsAnswers, resolveHsaEarnings } from "./hsaEarnings.js";
import { resolveStatedAdjustments } from "./statedAdjustments.js";
import { treatyMissingInputs } from "./treatyAnswers.js";

/*
 * Default: file with Form 540. Set the explicit decision false to opt out.
 * Form 540 2EZ takes no Schedule CA: its income needs no California adjustment
 * (ca-540-2ez-booklet-2025::sec::check-the-table-below-to-make-sure-you-qualify-to-use-form-540-2ez::b02).
 */
export function resolveScheduleCaInfo(inputs: ResolverInputs): ScheduleCaFilingInfo {
  const files540 =
    inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true && !files540TwoEZ(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_ca",
    fallbacks: [
      {
        rule: "fallback: must_file_ca_540 = true",
        value: files540,
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
    ],
  });
  const stated = resolveStatedAdjustments(inputs);
  const caInvestmentFees = num(inputs, CA_MISC_DEDUCTION_KEYS.investmentFees);
  // Part II waits with the increased standard deduction, so line 21 asks nothing then.
  const { mustFile, increasedStandardDeduction: raised } = resolveScheduleAInfo(inputs);
  const itemizes = mustFile?.["schedule-a"]?.value === true && raised === false;
  const { activityMissingInputs, ...activities } = resolveActivityAdjustments(inputs);
  return {
    mustFile: { "schedule-ca": resolution },
    /* A California itemizer states the fees once (Part II line 21); 0 is an answer. */
    missingInputs: {
      "schedule-ca": [
        ...(files540 && itemizes
          ? missingInputs({ [CA_MISC_DEDUCTION_KEYS.investmentFees]: caInvestmentFees })
          : []),
        ...activityMissingInputs,
        // A treaty exemption on Schedule 1 line 8z: does California exempt it too (line 8z column C)?
        ...(files540 ? treatyMissingInputs(inputs) : []),
        // Lines 2b and 3b column C: each HSA's interest and dividends; 0 is an answer.
        ...(files540 ? missingInputs(hsaEarningsAnswers(inputs)) : []),
        // Line 2b column C: how much of the tax-exempt interest California taxes; 0 is an answer.
        ...(files540 && stated.caExemptInterestWaits ? [caScheduleCaAdditionKey("2b")] : []),
      ],
    },
    caInvestmentFees,
    ...activities,
    // The columns B and C the taxpayer states (schedule-ca/statedAdjustments.ts).
    ...stated,
    ...resolveHsaEarnings(inputs),
  };
}
