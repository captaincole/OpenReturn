import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8275FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who discloses an item or position, not one contrary to a regulation, that the return does not otherwise disclose adequately, to avoid parts of the accuracy-related penalty and the preparer penalty.
 * The instructions are in the Instructions for Form 8275 (Rev. October 2024), whose sidecar is irs-8275-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a disclosed position, so no fact turns it on: only the decision does.
 */
export function resolve8275Info(inputs: ResolverInputs): Form8275FilingInfo {
  return {
    mustFile: {
      "form-8275": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8275",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
