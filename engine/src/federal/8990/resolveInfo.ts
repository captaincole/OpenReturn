import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8990FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer with business interest expense, a disallowed business interest expense carryforward, or current or prior year excess business interest expense, unless an exclusion applies (the small business exemption among them).
 * The instructions are in the Instructions for Form 8990 (Rev. December 2025), whose sidecar is irs-8990-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for business interest expense or its carryforward, so no fact turns it on: only the decision does.
 */
export function resolve8990Info(inputs: ResolverInputs): Form8990FilingInfo {
  return {
    mustFile: {
      "form-8990": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8990",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
