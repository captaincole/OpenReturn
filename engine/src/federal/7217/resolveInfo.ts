import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form7217FilingInfo } from "./filingInfo.js";

/*
 * Who files: a partner who receives a distribution of property subject to section 732 from a partnership, one form for each date of distribution during the tax year.
 * The instructions are in the Instructions for Form 7217 (December 2024), whose sidecar is irs-7217-inst-2025.
 * The form has no rules yet, and the engine has no fact for a property distribution from a partnership, so no fact turns it on: only the decision does.
 */
export function resolve7217Info(inputs: ResolverInputs): Form7217FilingInfo {
  return {
    mustFile: {
      "form-7217": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_7217",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
