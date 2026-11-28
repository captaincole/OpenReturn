import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8995AScheduleDFilingInfo } from "./filingInfo.js";

/*
 * Who files: a patron of a specified agricultural or horticultural cooperative who files Form 8995-A and gets qualified payments from the cooperative; it figures the patron reduction for each trade or business.
 * The instructions are in the Instructions for Form 8995-A (2025), whose sidecar is irs-8995a-inst-2025.
 * The form has no rules yet, and the engine has no fact for qualified payments from a cooperative, so no fact turns it on: only the decision does.
 */
export function resolve8995AScheduleDInfo(inputs: ResolverInputs): Form8995AScheduleDFilingInfo {
  return {
    mustFile: {
      "form-8995-a-schedule-d": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8995_a_schedule_d",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
