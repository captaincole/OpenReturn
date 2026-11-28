import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8995AScheduleAFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who files Form 8995-A with taxable income above the threshold and has a specified service trade or business; it reduces the business's QBI, W-2 wages and UBIA by the applicable percentage.
 * The instructions are in the Instructions for Form 8995-A (2025), whose sidecar is irs-8995a-inst-2025.
 * The form has no rules yet, and Form 8995-A's resolver does not turn it on, so no fact turns it on: only the decision does.
 */
export function resolve8995AScheduleAInfo(inputs: ResolverInputs): Form8995AScheduleAFilingInfo {
  return {
    mustFile: {
      "form-8995-a-schedule-a": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8995_a_schedule_a",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
