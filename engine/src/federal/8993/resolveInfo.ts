import {
  getSection250DeductionFact,
  SECTION_250_DEDUCTION_FACT_KEY,
  type Section250DeductionFactValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form8993PartIII } from "./deduction.js";
import type { Form8993FilingInfo, Form8993Lines } from "./filingInfo.js";
import { form8993PartI, form8993PartII } from "./lines.js";

/* Every line of the form from the stated amounts: Part I, Part II, then Part III from their results. */
export function form8993Lines(stated: Section250DeductionFactValue): Form8993Lines {
  const partI =
    stated.deductionEligibleIncome === undefined
      ? undefined
      : form8993PartI(stated.deductionEligibleIncome);
  const partII =
    stated.foreignDerivedIncome === undefined
      ? undefined
      : form8993PartII(stated.foreignDerivedIncome);
  const partIII = form8993PartIII({
    line6: partI?.line6,
    line8: partI?.line8,
    line19: partII?.line19,
    giltiInclusion: stated.giltiInclusion,
    taxableIncome: stated.taxableIncome,
    section78GrossUpOnGilti: stated.section78GrossUpOnGilti,
  });
  return { partI, partII, partIII };
}

/*
 * Who files: "All domestic corporations (and U.S. individual shareholders of
 * controlled foreign corporations (CFCs) making a section 962 election (962
 * electing individual)) must use Form 8993 to determine the allowable deduction
 * under section 250" (irs-8993-inst-2025::sec::who-must-file::b01). The engine
 * prepares an individual's return and has no fact for a section 962 election,
 * so only the explicit decision files the form. A decision to file with no
 * section 250 fact waits for the fact, so Cade asks for it.
 */
export function resolve8993Info(inputs: ResolverInputs): Form8993FilingInfo {
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8993",
    fallbacks: [{ rule: "fallback: only the explicit decision files Form 8993", value: false }],
  });
  const filed = { mustFile: { "form-8993": mustFile } };
  if (mustFile.value !== true) return filed;
  const fact = getSection250DeductionFact(inputs.facts);
  if (fact === undefined)
    return { ...filed, missingInputs: { "form-8993": [SECTION_250_DEDUCTION_FACT_KEY] } };
  return { ...filed, form8993: form8993Lines(fact.value) };
}
