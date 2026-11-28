import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1310FilingInfo } from "./filingInfo.js";

/*
 * Who files: a person who claims a refund due a deceased taxpayer when line A, B or C of the form applies; a surviving spouse on a joint return, and a court-appointed or certified personal representative who attaches the court certificate, do not file it.
 * The form holds its own instructions (Rev. December 2025), whose sidecar is irs-1310-form-2025.
 * The form has no rules yet, and the engine has no fact for a deceased taxpayer or a claimant, so no fact turns it on: only the decision does.
 */
export function resolve1310Info(inputs: ResolverInputs): Form1310FilingInfo {
  return {
    mustFile: {
      "form-1310": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1310",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
