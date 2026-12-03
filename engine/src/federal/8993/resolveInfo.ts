import {
  getSection250DeductionFact,
  SECTION_250_DEDUCTION_FACT_KEY,
  type Section250DeductionFactValue,
} from "../../facts/index.js";
import {
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve8992Info } from "../8992/resolveInfo.js";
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

/* The reason Parts I and II are unsupported on an individual's return when the fact states them. */
export const CORPORATE_PARTS_REASON =
  "Parts I and II figure a domestic corporation's FDII; a section 962 electing individual takes " +
  "only the GILTI part of the section 250 deduction (26 CFR 1.962-1(b)(1)(i)(B)), and the engine " +
  "prepares only an individual's return.";

/*
 * DECISION (2026-11-29, by the author, 8993-3): on an individual's return,
 * Parts I and II are not filled, line 21 is 0, and lines 22 to 29 take the
 * GILTI inclusion alone. The instructions name the 962 electing individual as a
 * filer with no line carved out: "All domestic corporations (and U.S. individual
 * shareholders of controlled foreign corporations (CFCs) making a section 962
 * election (962 electing individual)) must use Form 8993"
 * (irs-8993-inst-2025::sec::who-must-file::b01), and line 23 adds FDII to GILTI
 * (irs-8993-face-2025::sec::face-part-iii::b01). The regulation allows the
 * individual "The portion of the deduction under section 250 ... equal to the
 * percentage applicable to global intangible low-taxed income ... multiplied by
 * the sum of" the GILTI inclusion and its section 78 amount, "but no other
 * deductions or amounts" (cfr-26-2025::sec::s1.962-1::b-1-i-B), and the Form
 * 1040 instructions speak only of "a deduction under section 250 with respect to
 * any income inclusions under section 951A" (irs-1040-inst-2025::sec::itemized-deductions::b01).
 * The engine follows the regulation, because only the line 29 instruction names
 * the "962 electing individual" (irs-8993-inst-2025::sec::line-29::b01) and a
 * stated FDII would shrink the GILTI deduction through lines 25 to 27. A stated
 * Part I or II is unsupported, so no amount is dropped in silence.
 */
export function form8993IndividualLines(stated: Section250DeductionFactValue): Form8993Lines {
  const { deductionEligibleIncome, foreignDerivedIncome, ...gilti } = stated;
  const statesCorporateParts =
    deductionEligibleIncome !== undefined || foreignDerivedIncome !== undefined;
  const lines = form8993Lines(gilti);
  return statesCorporateParts
    ? { ...lines, corporatePartsUnsupported: CORPORATE_PARTS_REASON }
    : lines;
}

/*
 * Who files: "All domestic corporations (and U.S. individual shareholders of
 * controlled foreign corporations (CFCs) making a section 962 election (962
 * electing individual)) must use Form 8993 to determine the allowable deduction
 * under section 250" (irs-8993-inst-2025::sec::who-must-file::b01). The engine
 * prepares an individual's return, so its filer is a 962 electing individual
 * (form8993IndividualLines). The explicit decision files it; without one, a
 * return with Form 1118 (the election, federal/section962.ts) and a GILTI
 * inclusion on Form 8992 files it, because the election's tax takes the
 * section 250 deduction from line 29 (federal/section962Tax.ts). A filed form
 * with no section 250 fact waits for the fact, so Cade asks for it.
 */
export function resolve8993Info(inputs: ResolverInputs): Form8993FilingInfo {
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8993",
    fallbacks: [giltiWithElection(inputs)],
  });
  const filed = { mustFile: { "form-8993": mustFile } };
  if (mustFile.value !== true) return filed;
  const fact = getSection250DeductionFact(inputs.facts);
  if (fact === undefined)
    return { ...filed, missingInputs: { "form-8993": [SECTION_250_DEDUCTION_FACT_KEY] } };
  return { ...filed, form8993: form8993IndividualLines(fact.value) };
}

/* The fallback: Form 1118 files by its decision and Form 8992 Part II line 5 is above 0. */
function giltiWithElection(inputs: ResolverInputs): MustFileFallback {
  const election = inputs.decisionByKey.get("decisions.scope.must_file_1118") === true;
  const gilti = election ? (resolve8992Info(inputs).form8992Figures?.lines.partII?.line5 ?? 0) : 0;
  return {
    rule: `fallback: Form 1118 files (a section 962 election) and Form 8992 Part II line 5 is $${gilti}`,
    value: gilti > 0,
    triggeredByDecisionKeys: gilti > 0 ? ["decisions.scope.must_file_1118"] : [],
  };
}
