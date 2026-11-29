import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1118FilingInfo } from "./filingInfo.js";

/*
 * Who files: a corporation that elects the foreign tax credit under section 901, and a corporation with an addition to, a reduction of or a recapture of an overall foreign loss, overall domestic loss or separate limitation loss account.
 * The instructions are the Instructions for Form 1118 (Rev. December 2025), whose sidecar is irs-1118-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a corporation's foreign tax credit, so no fact turns it on: only the decision does.
 */
export function resolve1118Info(inputs: ResolverInputs): Form1118FilingInfo {
  return {
    mustFile: {
      "form-1118": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1118",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
