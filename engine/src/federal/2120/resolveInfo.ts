import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form2120FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who claims a qualifying relative under a multiple support agreement: it names each other eligible person who paid over 10% of the support and says that each one signed a statement that waives the claim.
 * The form holds its own instructions (Rev. December 2025), whose sidecar is irs-2120-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a multiple support agreement, so no fact turns it on: only the decision does.
 */
export function resolve2120Info(inputs: ResolverInputs): Form2120FilingInfo {
  return {
    mustFile: {
      "form-2120": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_2120",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
