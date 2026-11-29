import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5471ScheduleEFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5471 filer, to report the income, war profits and excess profits taxes that the foreign corporation paid, accrued or is deemed to have paid (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b01).
 * The instructions are in the Instructions for Form 5471 (Rev. December 2025), whose sidecar is irs-5471-inst-2025.
 * The form has no rules yet, and Form 5471 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5471ScheduleEInfo(inputs: ResolverInputs): Form5471ScheduleEFilingInfo {
  return {
    mustFile: {
      "form-5471-schedule-e": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5471_schedule_e",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
