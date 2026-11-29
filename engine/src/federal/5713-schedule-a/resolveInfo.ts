import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5713ScheduleAFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5713 filer that participated in or cooperated with an international boycott and uses the international boycott factor to figure the loss of tax benefits.
 * The schedule holds its own instructions (Rev. December 2010), whose sidecar is irs-5713-scha-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 5713 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5713ScheduleAInfo(inputs: ResolverInputs): Form5713ScheduleAFilingInfo {
  return {
    mustFile: {
      "form-5713-schedule-a": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5713_schedule_a",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
