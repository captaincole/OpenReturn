import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8854FilingInfo } from "./filingInfo.js";

/*
 * Who files: an initial statement (Parts I and II) by a person who gave up U.S. citizenship or ended long-term residency in 2025; an annual statement (Parts I and III) by an earlier expatriate who deferred tax, has eligible deferred compensation, or is a beneficiary of a nongrantor trust.
 * The instructions are the 2025 Instructions for Form 8854, whose sidecar is irs-8854-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for expatriation, so no fact turns it on: only the decision does.
 */
export function resolve8854Info(inputs: ResolverInputs): Form8854FilingInfo {
  return {
    mustFile: {
      "form-8854": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8854",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
