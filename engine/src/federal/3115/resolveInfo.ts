import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form3115FilingInfo } from "./filingInfo.js";

/*
 * Who files: the filer that requests a change in an overall accounting method or in the accounting treatment of any item (Rev. Proc. 2015-13); the change usually brings a section 481(a) adjustment.
 * The instructions are the Instructions for Form 3115 (Rev. December 2022), whose sidecar is irs-3115-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a change in accounting method, so no fact turns it on: only the decision does.
 */
export function resolve3115Info(inputs: ResolverInputs): Form3115FilingInfo {
  return {
    mustFile: {
      "form-3115": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_3115",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
