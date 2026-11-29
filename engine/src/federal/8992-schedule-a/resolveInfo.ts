import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8992ScheduleAFilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. shareholder that files Form 8992, to report its pro rata share of the amounts of each controlled foreign corporation from Schedule I-1 (Form 5471) (irs-8992-inst-2025::sec::schedule-a::b01).
 * The instructions are in the Instructions for Form 8992 (Rev. December 2024), whose sidecar is irs-8992-inst-2025.
 * The form has no rules yet, and Form 8992 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8992ScheduleAInfo(inputs: ResolverInputs): Form8992ScheduleAFilingInfo {
  return {
    mustFile: {
      "form-8992-schedule-a": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8992_schedule_a",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
