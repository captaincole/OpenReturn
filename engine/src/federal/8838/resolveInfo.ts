import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8838FilingInfo } from "./filingInfo.js";

/*
 * Who files: a United States transferor, a U.S. citizen or resident among them, that enters into a gain recognition agreement under section 367(a) or 367(e)(2), to extend the time to assess tax on the transferred property.
 * The form holds its own instructions (Rev. December 2012), whose sidecar is irs-8838-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a gain recognition agreement, so no fact turns it on: only the decision does.
 */
export function resolve8838Info(inputs: ResolverInputs): Form8838FilingInfo {
  return {
    mustFile: {
      "form-8838": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8838",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
