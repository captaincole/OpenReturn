import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form970FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who elects the last-in, first-out (LIFO) inventory method under section 472, with the return for the first tax year it uses the method (or a statement with the same information).
 * The form holds its own instructions (Rev. November 2020), whose sidecar is irs-970-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for an inventory method, so no fact turns it on: only the decision does.
 */
export function resolve970Info(inputs: ResolverInputs): Form970FilingInfo {
  return {
    mustFile: {
      "form-970": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_970",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
