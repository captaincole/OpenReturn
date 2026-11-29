import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8873FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer who excludes extraterritorial income. The American Jobs Creation Act of 2004 repealed the exclusion for transactions after 2004, and the binding contract exception ended for tax years that begin after May 17, 2006, so a 2025 return rarely has one; the IRS still lists the form as current.
 * The instructions are the Instructions for Form 8873 (Rev. September 2017, for the December 2010 form), whose sidecar is irs-8873-inst-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for extraterritorial income, so no fact turns it on: only the decision does.
 */
export function resolve8873Info(inputs: ResolverInputs): Form8873FilingInfo {
  return {
    mustFile: {
      "form-8873": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8873",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
