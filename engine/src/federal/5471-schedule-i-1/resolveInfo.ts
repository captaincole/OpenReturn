import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5471ScheduleI1FilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5471 filer, to report the amounts of the controlled foreign corporation that its U.S. shareholders use for the section 951A inclusion on Form 8992 (irs-5471-inst-2025::sec::schedule-i-1::b01).
 * The instructions are in the Instructions for Form 5471 (Rev. December 2025), whose sidecar is irs-5471-inst-2025.
 * The form has no rules yet, and Form 5471 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5471ScheduleI1Info(inputs: ResolverInputs): Form5471ScheduleI1FilingInfo {
  return {
    mustFile: {
      "form-5471-schedule-i-1": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5471_schedule_i_1",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
