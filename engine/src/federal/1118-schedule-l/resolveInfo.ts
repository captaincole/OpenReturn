import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1118ScheduleLFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer that has a foreign tax redetermination under section 905(c), with the return for the tax year in which the redetermination occurs.
 * The instructions are the Instructions for Schedule L (Form 1118) (Rev. December 2025), whose sidecar is irs-1118-schl-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 1118 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve1118ScheduleLInfo(inputs: ResolverInputs): Form1118ScheduleLFilingInfo {
  return {
    mustFile: {
      "form-1118-schedule-l": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1118_schedule_l",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
