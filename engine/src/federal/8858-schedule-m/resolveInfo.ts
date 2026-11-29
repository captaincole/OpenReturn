import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8858ScheduleMFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 8858 filer, to report the transactions between the foreign disregarded entity or foreign branch and the filer or other related entities.
 * The instructions are in the Instructions for Form 8858 (Rev. December 2024), whose sidecar is irs-8858-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 8858 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8858ScheduleMInfo(inputs: ResolverInputs): Form8858ScheduleMFilingInfo {
  return {
    mustFile: {
      "form-8858-schedule-m": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8858_schedule_m",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
