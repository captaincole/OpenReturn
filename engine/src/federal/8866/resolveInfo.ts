import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8866FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who depreciates property placed in service after September 13, 1995, under the income forecast method, to figure look-back interest under section 167(g)(2) in a recomputation year.
 * The instructions are the Instructions for Form 8866 (Rev. December 2025), whose sidecar is irs-8866-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for the income forecast method, so no fact turns it on: only the decision does.
 */
export function resolve8866Info(inputs: ResolverInputs): Form8866FilingInfo {
  return {
    mustFile: {
      "form-8866": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8866",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
