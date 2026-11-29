import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1065ScheduleDFilingInfo } from "./filingInfo.js";

/*
 * Who files: a partnership, with Form 1065 or Form 8865, to report its capital gains and losses, the totals from Form 8949 and its share of the gains of other partnerships, estates and trusts.
 * It is a schedule of the partnership's own return, not of Form 1040; a partner gets the amounts on Schedule K-1. The engine never computes the entity's own return.
 * The instructions are the 2025 Instructions for Schedule D (Form 1065), whose sidecar is irs-1065-schd-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for a partnership's own sales, so no fact turns it on: only the decision does.
 */
export function resolve1065ScheduleDInfo(inputs: ResolverInputs): Form1065ScheduleDFilingInfo {
  return {
    mustFile: {
      "form-1065-schedule-d": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_1065_schedule_d",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
