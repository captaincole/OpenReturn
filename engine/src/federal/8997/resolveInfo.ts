import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8997FilingInfo } from "./filingInfo.js";

/*
 * Who files: an eligible taxpayer that holds a qualified opportunity fund investment at any time during the tax year.
 * The form holds its own instructions (2025), whose sidecar is irs-8997-form-2025.
 * The form has no rules yet, and the engine has no fact for a qualified opportunity fund investment, so no fact turns it on: only the decision does.
 */
export function resolve8997Info(inputs: ResolverInputs): Form8997FilingInfo {
  return {
    mustFile: {
      "form-8997": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8997",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
