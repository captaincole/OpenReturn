import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1116ScheduleBFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who files Form 1116 and has a foreign tax carryover from a prior year, or a carryover to the next year; it reconciles the prior year's carryover with this year's, one schedule for each separate category.
 * The instructions are in the Instructions for Schedule B (Form 1116) (Rev. December 2022), whose sidecar is irs-1116-schb-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a foreign tax carryover, so no fact turns it on: only the decision does.
 */
export function resolve1116ScheduleBInfo(inputs: ResolverInputs): Form1116ScheduleBFilingInfo {
  return {
    mustFile: {
      "form-1116-schedule-b": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1116_schedule_b",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
