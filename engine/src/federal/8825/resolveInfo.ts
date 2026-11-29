import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8825FilingInfo } from "./filingInfo.js";

/*
 * Who files: a partnership or an S corporation, with Form 1065 or Form 1120-S, to report the income and expenses of its rental real estate activities.
 * It is a form of the entity's own return, not of Form 1040; an owner gets the amounts on Schedule K-1. The engine never computes the entity's own return.
 * The instructions are the Instructions for Form 8825 and Schedule A (Rev. December 2025), whose sidecar is irs-8825-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, so no fact turns it on: only the decision does.
 */
export function resolve8825Info(inputs: ResolverInputs): Form8825FilingInfo {
  return {
    mustFile: {
      "form-8825": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8825",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
