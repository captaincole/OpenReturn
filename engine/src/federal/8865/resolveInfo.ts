import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8865FilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. person in one or more of the categories of filers for a foreign partnership (a partner with control, a 10% partner, a transferor of property, or a person whose interest changes).
 * The instructions are the 2025 Instructions for Form 8865, whose sidecar is irs-8865-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for an interest in a foreign partnership, so no fact turns it on: only the decision does.
 */
export function resolve8865Info(inputs: ResolverInputs): Form8865FilingInfo {
  return {
    mustFile: {
      "form-8865": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8865",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
