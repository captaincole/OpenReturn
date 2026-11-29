import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8689FilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. citizen or resident alien who is not a bona fide resident of the U.S. Virgin Islands and has income from USVI sources or income effectively connected with a USVI trade or business.
 * The form holds its own instructions (2025), whose sidecar is irs-8689-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for income from USVI sources, so no fact turns it on: only the decision does.
 */
export function resolve8689Info(inputs: ResolverInputs): Form8689FilingInfo {
  return {
    mustFile: {
      "form-8689": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8689",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
