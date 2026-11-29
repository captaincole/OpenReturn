import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8858FilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. person who is the direct owner of a foreign disregarded entity, or who operates a foreign branch, and some other U.S. persons that the instructions name by category.
 * The instructions are the Instructions for Form 8858 (Rev. December 2024), whose sidecar is irs-8858-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a foreign disregarded entity or a foreign branch, so no fact turns it on: only the decision does.
 */
export function resolve8858Info(inputs: ResolverInputs): Form8858FilingInfo {
  return {
    mustFile: {
      "form-8858": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8858",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
