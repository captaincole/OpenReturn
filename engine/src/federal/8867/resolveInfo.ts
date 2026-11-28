import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8867FilingInfo } from "./filingInfo.js";

/*
 * Who files: a paid tax return preparer who prepares a return that claims the EIC, the CTC, ACTC or ODC, the AOTC, or head of household filing status; the preparer files it with the return.
 * The instructions are in the Instructions for Form 8867 (Rev. November 2025), whose sidecar is irs-8867-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a paid preparer, so no fact turns it on: only the decision does.
 */
export function resolve8867Info(inputs: ResolverInputs): Form8867FilingInfo {
  return {
    mustFile: {
      "form-8867": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8867",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
