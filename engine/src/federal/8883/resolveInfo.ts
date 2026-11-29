import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8883FilingInfo } from "./filingInfo.js";

/*
 * Who files: the old target and the new target corporation of a section 338(g) or 338(h)(10) election, to report the deemed sale of the target's assets; for an S corporation target, a shareholder reports the gain that passes through.
 * The instructions are the Instructions for Form 8883 (Rev. October 2017), whose sidecar is irs-8883-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8883Info(inputs: ResolverInputs): Form8883FilingInfo {
  return {
    mustFile: {
      "form-8883": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8883",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
