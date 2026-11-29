import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { ScheduleRdpFilingInfo } from "./filingInfo.js";

/*
 * ca-540-inst-2025::sec::line-13-federal-adjusted-gross-income-agi-from-federal-form-1040-or-form-1040-sr-line-11b::b02:
 * RDPs who file as married/RDP filing separately, former RDPs who file single, and RDPs with
 * RDP adjustments use this worksheet (or a federal pro forma Form 1040) for Form 540, line 13.
 * The engine has no fact for an RDP yet, and the form has no rules yet: only the decision turns it on.
 */
export function resolveScheduleRdpInfo(inputs: ResolverInputs): ScheduleRdpFilingInfo {
  return {
    mustFile: {
      "schedule-rdp": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_schedule_rdp",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
