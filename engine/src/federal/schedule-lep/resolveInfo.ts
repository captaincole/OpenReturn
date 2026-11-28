import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { ScheduleLepFilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer with limited English proficiency who asks the IRS to send written communications in another language, or to change back to English; a joint return files one schedule for each spouse who asks.
 * The form holds its own instructions (Rev. December 2024), whose sidecar is irs-1040slep-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a language preference, so no fact turns it on: only the decision does.
 */
export function resolveScheduleLepInfo(inputs: ResolverInputs): ScheduleLepFilingInfo {
  return {
    mustFile: {
      "schedule-lep": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_schedule_lep",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
