import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8995AScheduleBFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who files Form 8995-A and chooses to aggregate trades or businesses, or who reports an aggregation that a pass-through entity made.
 * The instructions are in the Instructions for Form 8995-A (2025), whose sidecar is irs-8995a-inst-2025.
 * The form has no rules yet, and the engine has no fact for an aggregation of businesses, so no fact turns it on: only the decision does.
 */
export function resolve8995AScheduleBInfo(inputs: ResolverInputs): Form8995AScheduleBFilingInfo {
  return {
    mustFile: {
      "form-8995-a-schedule-b": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8995_a_schedule_b",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
