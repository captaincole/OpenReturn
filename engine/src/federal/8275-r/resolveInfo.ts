import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8275RFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who takes a return position contrary to a Treasury regulation and discloses it.
 * The instructions are in the Instructions for Form 8275-R (Rev. November 2024), whose sidecar is irs-8275r-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a position contrary to a regulation, so no fact turns it on: only the decision does.
 */
export function resolve8275RInfo(inputs: ResolverInputs): Form8275RFilingInfo {
  return {
    mustFile: {
      "form-8275-r": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8275_r",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
