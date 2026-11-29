import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8978ScheduleAFilingInfo } from "./filingInfo.js";

/*
 * Who files: a partner who files Form 8978, to list the review year adjustments from each source (a BBA audit or an AAR) that change the partner's tax.
 * The instructions are in the Instructions for Form 8978 (Rev. December 2024), whose sidecar is irs-8978-inst-2025.
 * The form has no rules yet, and Form 8978's resolver does not turn it on, so no fact turns it on: only the decision does.
 */
export function resolve8978ScheduleAInfo(inputs: ResolverInputs): Form8978ScheduleAFilingInfo {
  return {
    mustFile: {
      "form-8978-schedule-a": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8978_schedule_a",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
