import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8886FilingInfo } from "./filingInfo.js";

/*
 * Who files: any taxpayer that participates in a reportable transaction and must file a federal tax return, one form for each reportable transaction.
 * The instructions are in the Instructions for Form 8886 (Rev. October 2022), whose sidecar is irs-8886-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a reportable transaction, so no fact turns it on: only the decision does.
 */
export function resolve8886Info(inputs: ResolverInputs): Form8886FilingInfo {
  return {
    mustFile: {
      "form-8886": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8886",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
