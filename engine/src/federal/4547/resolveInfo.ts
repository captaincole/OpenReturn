import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form4547FilingInfo } from "./filingInfo.js";

/*
 * Who files: a parent or guardian who elects to open a Trump account for an eligible child, and who may elect the $1,000 pilot program contribution for an eligible child.
 * The instructions are in the Instructions for Form 4547 (Rev. December 2025), whose sidecar is irs-4547-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a Trump account election, so no fact turns it on: only the decision does.
 */
export function resolve4547Info(inputs: ResolverInputs): Form4547FilingInfo {
  return {
    mustFile: {
      "form-4547": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_4547",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
