import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5713FilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. person that has operations in or related to a boycotting country, or with the government, a company or a national of a boycotting country.
 * The instructions are the Instructions for Form 5713 (Rev. September 2018), whose sidecar is irs-5713-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for operations related to a boycotting country, so no fact turns it on: only the decision does.
 */
export function resolve5713Info(inputs: ResolverInputs): Form5713FilingInfo {
  return {
    mustFile: {
      "form-5713": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5713",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
