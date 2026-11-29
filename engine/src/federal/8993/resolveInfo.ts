import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8993FilingInfo } from "./filingInfo.js";

/*
 * Who files: a domestic corporation, or an individual U.S. shareholder of a controlled foreign corporation who makes the section 962 election, to figure the section 250 deduction.
 * The instructions are the Instructions for Form 8993 (Rev. December 2025), whose sidecar is irs-8993-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a section 962 election, so no fact turns it on: only the decision does.
 */
export function resolve8993Info(inputs: ResolverInputs): Form8993FilingInfo {
  return {
    mustFile: {
      "form-8993": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8993",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
