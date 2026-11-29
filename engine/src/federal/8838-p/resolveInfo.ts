import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8838PFilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. transferor, a U.S. citizen or resident among them, that contributes section 721(c) property to a section 721(c) partnership and applies the gain deferral method (Regulations section 1.721(c)-3).
 * The form holds its own instructions (Rev. October 2021), whose sidecar is irs-8838p-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a section 721(c) contribution, so no fact turns it on: only the decision does.
 */
export function resolve8838PInfo(inputs: ResolverInputs): Form8838PFilingInfo {
  return {
    mustFile: {
      "form-8838-p": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8838_p",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
