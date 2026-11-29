import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1118ScheduleIFilingInfo } from "./filingInfo.js";

/*
 * Who files: a corporation that claims a credit for income taxes paid, accrued or deemed paid on combined foreign oil and gas income.
 * The schedule holds its own instructions (Rev. December 2021), whose sidecar is irs-1118-schi-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 1118 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve1118ScheduleIInfo(inputs: ResolverInputs): Form1118ScheduleIFilingInfo {
  return {
    mustFile: {
      "form-1118-schedule-i": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1118_schedule_i",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
