import {
  SECTION_1256_CARRYBACK_KEY,
  STRADDLE_ELECTIONS_KEY,
  form6781FactKeys,
  getForm6781AdjustmentFacts,
  getSection1256Facts,
  getStraddlePositionFacts,
  getYearEndPositionFacts,
  type Section1256CarrybackFactValue,
  type StraddleElectionsFactValue,
} from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form6781FilingInfo } from "./filingInfo.js";
import { line1Row } from "./lines.js";
import { form6781Plan } from "./plan.js";

const FORM_ID = "form-6781";

/*
 * Who files: "Use Form 6781 to report: Any capital gain or loss on section 1256
 * contracts under the mark-to-market rules, and Gains and losses under section
 * 1092 from straddle positions" (irs-6781-form-2025::sec::general-instructions::b01).
 * A 1099-B with boxes 8–11, a contract with no 1099-B, a straddle position, a
 * line 4 item or a box C election (form6781FactKeys) files the form; the
 * explicit decision still wins.
 */
export function resolve6781Info(inputs: ResolverInputs): Form6781FilingInfo {
  const triggers = form6781FactKeys(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_6781",
    fallbacks: [
      {
        rule: `fallback: ${triggers.length} section 1256, straddle or Form 6781 fact(s) present`,
        value: triggers.length > 0,
        triggeredByFactKeys: triggers,
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return filed;
  const plan = form6781Plan({
    rows: getSection1256Facts(inputs.facts).map(line1Row),
    adjustments: getForm6781AdjustmentFacts(inputs.facts),
    positions: getStraddlePositionFacts(inputs.facts),
    yearEnd: getYearEndPositionFacts(inputs.facts),
    elections: inputs.factByKey.get(STRADDLE_ELECTIONS_KEY) as
      StraddleElectionsFactValue | undefined,
    carryback: inputs.factByKey.get(SECTION_1256_CARRYBACK_KEY) as
      Section1256CarrybackFactValue | undefined,
    filingStatus: filingStatusOf(inputs),
  });
  return { ...filed, form6781: plan, missingInputs: { [FORM_ID]: plan.missing } };
}
