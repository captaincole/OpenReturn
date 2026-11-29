import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8865ScheduleOFilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. person that transfers property to a foreign partnership, as section 6038B requires.
 * The instructions are in the 2025 Instructions for Form 8865, whose sidecar is irs-8865-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 8865 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8865ScheduleOInfo(inputs: ResolverInputs): Form8865ScheduleOFilingInfo {
  return {
    mustFile: {
      "form-8865-schedule-o": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8865_schedule_o",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
