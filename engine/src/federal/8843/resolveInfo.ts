import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8843FilingInfo } from "./filingInfo.js";

/*
 * Who files: an alien individual (other than a foreign government-related individual) who excludes days of presence from the substantial presence test as an exempt individual (teacher, trainee, student, professional athlete) or because of a medical condition.
 * The form holds its own instructions (2025), whose sidecar is irs-8843-form-2025, which is not in the corpus yet.
 * The form has no rules yet, and the engine has no fact for excluded days of presence, so no fact turns it on: only the decision does.
 */
export function resolve8843Info(inputs: ResolverInputs): Form8843FilingInfo {
  return {
    mustFile: {
      "form-8843": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_8843",
        fallbacks: [{ rule: "fallback: the form has no rules yet", value: false }],
      }),
    },
  };
}
