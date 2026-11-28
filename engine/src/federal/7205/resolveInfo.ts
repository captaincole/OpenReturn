import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form7205FilingInfo } from "./filingInfo.js";

/*
 * Who files: an individual or business entity that claims the section 179D deduction for energy efficient commercial building property placed in service during the tax year, as the building owner or as the designer.
 * The instructions are in the Instructions for Form 7205 (Rev. December 2025), whose sidecar is irs-7205-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for energy efficient commercial building property, so no fact turns it on: only the decision does.
 */
export function resolve7205Info(inputs: ResolverInputs): Form7205FilingInfo {
  return {
    mustFile: {
      "form-7205": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_7205",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
