import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8925FilingInfo } from "./filingInfo.js";

/*
 * Who files: every policyholder that owns one or more employer-owned life insurance contracts issued after August 17, 2006, for each tax year it owns them.
 * The form holds its own instructions (Rev. September 2017), whose sidecar is irs-8925-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for employer-owned life insurance, so no fact turns it on: only the decision does.
 */
export function resolve8925Info(inputs: ResolverInputs): Form8925FilingInfo {
  return {
    mustFile: {
      "form-8925": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8925",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
