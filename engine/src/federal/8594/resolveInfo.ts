import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8594FilingInfo } from "./filingInfo.js";

/*
 * Who files: the purchaser and the seller of a group of assets that makes up a trade or business, when goodwill or going concern value attaches or could attach to the assets and the purchaser's basis is figured only from the amount paid.
 * The instructions are in the Instructions for Form 8594 (Rev. November 2021), whose sidecar is irs-8594-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for the sale or purchase of a trade or business, so no fact turns it on: only the decision does.
 */
export function resolve8594Info(inputs: ResolverInputs): Form8594FilingInfo {
  return {
    mustFile: {
      "form-8594": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8594",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
