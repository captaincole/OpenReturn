import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8865SchedulePFilingInfo } from "./filingInfo.js";

/*
 * Who files: a U.S. person that acquires or disposes of an interest in a foreign partnership, or whose proportional interest changes, as section 6046A requires.
 * The instructions are in the 2025 Instructions for Form 8865, whose sidecar is irs-8865-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 8865 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8865SchedulePInfo(inputs: ResolverInputs): Form8865SchedulePFilingInfo {
  return {
    mustFile: {
      "form-8865-schedule-p": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8865_schedule_p",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
