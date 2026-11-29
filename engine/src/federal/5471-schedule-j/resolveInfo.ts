import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5471ScheduleJFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5471 filer, to report the accumulated earnings and profits of a controlled foreign corporation (irs-5471-inst-2025::sec::schedule-j::b01).
 * The instructions are in the Instructions for Form 5471 (Rev. December 2025), whose sidecar is irs-5471-inst-2025.
 * The form has no rules yet, and Form 5471 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5471ScheduleJInfo(inputs: ResolverInputs): Form5471ScheduleJFilingInfo {
  return {
    mustFile: {
      "form-5471-schedule-j": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5471_schedule_j",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
