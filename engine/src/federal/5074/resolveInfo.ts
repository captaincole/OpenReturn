import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5074FilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. citizen or resident alien who is not a bona fide resident of Guam or the CNMI, who files Form 1040 with adjusted gross income of $50,000 or more, and whose gross income includes at least $5,000 from Guam or CNMI sources.
 * The form holds its own instructions (2025), whose sidecar is irs-5074-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for income from Guam or CNMI sources, so no fact turns it on: only the decision does.
 */
export function resolve5074Info(inputs: ResolverInputs): Form5074FilingInfo {
  return {
    mustFile: {
      "form-5074": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5074",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
