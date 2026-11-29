import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5471ScheduleOFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Category 2 filer of Form 5471 (Part I) or a Category 3 filer (Part II), to report the organization or reorganization of the foreign corporation and the acquisition or disposition of its stock (irs-5471-inst-2025::sec::schedule-o::b01).
 * The instructions are in the Instructions for Form 5471 (Rev. December 2025), whose sidecar is irs-5471-inst-2025.
 * The form has no rules yet, and Form 5471 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5471ScheduleOInfo(inputs: ResolverInputs): Form5471ScheduleOFilingInfo {
  return {
    mustFile: {
      "form-5471-schedule-o": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5471_schedule_o",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
