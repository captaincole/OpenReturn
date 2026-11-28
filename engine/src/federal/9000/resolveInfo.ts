import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form9000FilingInfo } from "./filingInfo.js";

/*
 * Who files: a taxpayer with a print disability who elects to receive IRS written communications in an accessible format (braille, large print, audio or electronic), or who changes that election.
 * The form holds its own instructions (November 2021), whose sidecar is irs-9000-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for an alternative media preference, so no fact turns it on: only the decision does.
 */
export function resolve9000Info(inputs: ResolverInputs): Form9000FilingInfo {
  return {
    mustFile: {
      "form-9000": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_9000",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
