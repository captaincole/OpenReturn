import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { FormTTimberFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who claims a deduction for depletion of timber, elects under section 631(a) to treat the cutting of timber as a sale or exchange, or makes an outright sale of timber under section 631(b); an occasional sale (one or two in three years) needs no form.
 * The instructions are the Instructions for Form T (Timber) (Rev. December 2013), whose sidecar is irs-t-timber-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for timber, so no fact turns it on: only the decision does.
 */
export function resolveTTimberInfo(inputs: ResolverInputs): FormTTimberFilingInfo {
  return {
    mustFile: {
      "form-t-timber": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_t_timber",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
