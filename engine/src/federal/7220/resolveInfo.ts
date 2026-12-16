import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form7220FilingInfo } from "./filingInfo.js";

/*
 * irs-7220-inst-2025::sec::purpose-of-form::b01: "Use Form 7220 to report
 * information for each facility that you're claiming increased credit or
 * deduction amounts for satisfying certain PWA requirements", one form for each
 * facility. The engine has no fact for a facility's prevailing wage records yet,
 * so the form files by decision alone; write-binding-rules adds the fact and the
 * fallback.
 */
export function resolve7220Info(inputs: ResolverInputs): Form7220FilingInfo {
  return {
    mustFile: {
      "form-7220": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_7220",
        fallbacks: [],
      }),
    },
  };
}
