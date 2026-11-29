import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1118ScheduleKFilingInfo } from "./filingInfo.js";

/*
 * Who files: a corporation that files Form 1118 and has a foreign tax carryover in a separate category of income.
 * The instructions are the Instructions for Schedule K (Form 1118) (Rev. December 2018), whose sidecar is irs-1118-schk-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 1118 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve1118ScheduleKInfo(inputs: ResolverInputs): Form1118ScheduleKFilingInfo {
  return {
    mustFile: {
      "form-1118-schedule-k": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1118_schedule_k",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
