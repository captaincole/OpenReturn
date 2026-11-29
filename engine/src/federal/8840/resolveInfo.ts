import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8840FilingInfo } from "./filingInfo.js";

/*
 * Who files: an alien individual who meets the closer connection exception to the substantial presence test (present fewer than 183 days in 2025, not a green card holder) and claims to be a nonresident by that exception.
 * The form holds its own instructions (2025), whose sidecar is irs-8840-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for days of presence in the United States, so no fact turns it on: only the decision does.
 */
export function resolve8840Info(inputs: ResolverInputs): Form8840FilingInfo {
  return {
    mustFile: {
      "form-8840": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8840",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
