import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1118ScheduleJFilingInfo } from "./filingInfo.js";

/*
 * Who files: a corporation that files Form 1118, or that has an addition to, a reduction of or a recapture of an overall foreign loss, overall domestic loss or separate limitation loss account.
 * The instructions are the Instructions for Schedule J (Form 1118) (Rev. December 2020), whose sidecar is irs-1118-schj-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 1118 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve1118ScheduleJInfo(inputs: ResolverInputs): Form1118ScheduleJFilingInfo {
  return {
    mustFile: {
      "form-1118-schedule-j": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1118_schedule_j",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
