import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. transferor that applies the gain deferral method under section 721(c), to report an acceleration event or an exception to one.
 * The instructions are in the 2025 Instructions for Form 8865, whose sidecar is irs-8865-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 8865 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8865ScheduleHInfo(inputs: ResolverInputs): Form8865ScheduleHFilingInfo {
  return {
    mustFile: {
      "form-8865-schedule-h": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8865_schedule_h",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
