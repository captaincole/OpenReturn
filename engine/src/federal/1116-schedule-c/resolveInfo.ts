import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1116ScheduleCFilingInfo } from "./filingInfo.js";

/*
 * Who files: any taxpayer that has a foreign tax redetermination under section 905(c) in the tax year, whether or not it changes the U.S. tax, one schedule for each separate category.
 * The instructions are in the Instructions for Schedule C (Form 1116) (Rev. December 2025), whose sidecar is irs-1116-schc-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a foreign tax redetermination, so no fact turns it on: only the decision does.
 */
export function resolve1116ScheduleCInfo(inputs: ResolverInputs): Form1116ScheduleCFilingInfo {
  return {
    mustFile: {
      "form-1116-schedule-c": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1116_schedule_c",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
