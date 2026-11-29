import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form926FilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. citizen or resident, a domestic corporation, or a domestic estate or trust that transfers property to a foreign corporation in a transfer that section 6038B, 367(d) or 367(e) describes, and some transferors of cash.
 * The instructions are the Instructions for Form 926 (Rev. November 2018), whose sidecar is irs-926-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a transfer of property to a foreign corporation, so no fact turns it on: only the decision does.
 */
export function resolve926Info(inputs: ResolverInputs): Form926FilingInfo {
  return {
    mustFile: {
      "form-926": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_926",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
