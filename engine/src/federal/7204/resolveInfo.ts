import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form7204FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who elects to claim a provisional credit for a contested foreign income tax under Regulations section 1.905-1(c)(3) or 1.905-1(d)(4), with Form 1116 or Form 1118.
 * The instructions are the Instructions for Form 7204 (December 2022), whose sidecar is irs-7204-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a contested foreign tax, so no fact turns it on: only the decision does.
 */
export function resolve7204Info(inputs: ResolverInputs): Form7204FilingInfo {
  return {
    mustFile: {
      "form-7204": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_7204",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
