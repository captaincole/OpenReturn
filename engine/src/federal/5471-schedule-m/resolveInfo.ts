import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5471ScheduleMFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Category 4 filer of Form 5471, to report the transactions between the controlled foreign corporation and its shareholders or other related persons (irs-5471-inst-2025::sec::schedule-m::b01).
 * The instructions are in the Instructions for Form 5471 (Rev. December 2025), whose sidecar is irs-5471-inst-2025.
 * The form has no rules yet, and Form 5471 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5471ScheduleMInfo(inputs: ResolverInputs): Form5471ScheduleMFilingInfo {
  return {
    mustFile: {
      "form-5471-schedule-m": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5471_schedule_m",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
