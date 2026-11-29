import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5471ScheduleQFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5471 filer, to report the income, deductions, taxes and assets of the controlled foreign corporation by CFC income group (irs-5471-inst-2025::sec::schedule-q::b01).
 * The instructions are in the Instructions for Form 5471 (Rev. December 2025), whose sidecar is irs-5471-inst-2025.
 * The form has no rules yet, and Form 5471 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5471ScheduleQInfo(inputs: ResolverInputs): Form5471ScheduleQFilingInfo {
  return {
    mustFile: {
      "form-5471-schedule-q": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5471_schedule_q",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
