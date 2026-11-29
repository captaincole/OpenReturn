import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5713ScheduleCFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5713 filer that participated in or cooperated with an international boycott, to figure the tax effect of the boycott provisions.
 * The schedule holds its own instructions (Rev. September 2018), whose sidecar is irs-5713-schc-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and Form 5713 has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve5713ScheduleCInfo(inputs: ResolverInputs): Form5713ScheduleCFilingInfo {
  return {
    mustFile: {
      "form-5713-schedule-c": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_5713_schedule_c",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
