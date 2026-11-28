import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8082FilingInfo } from "./filingInfo.js";

/*
 * Who files: a partner, S corporation shareholder, estate or trust beneficiary, foreign trust owner or REMIC residual interest holder who reports an item in a way that is not consistent with the Schedule K-1, K-3, Q, Form 8986 or foreign trust statement, or a partner who files an administrative adjustment request.
 * The instructions are in the Instructions for Form 8082 (Rev. October 2025), whose sidecar is irs-8082-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for an inconsistent treatment of an item, so no fact turns it on: only the decision does.
 */
export function resolve8082Info(inputs: ResolverInputs): Form8082FilingInfo {
  return {
    mustFile: {
      "form-8082": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8082",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
