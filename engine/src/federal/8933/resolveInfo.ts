import {
  getCarbonOxideElectionFacts,
  getCarbonOxideFacilityFacts,
  getCarbonOxideRecaptureFacts,
  getCarbonOxideStorageOwnerFacts,
  makeCreditRecaptureLineFactKey,
  type CreditRecaptureLineFactValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { FormCopy } from "./cells.js";
import {
  filedOperatorFacts,
  filedUtilizationFacts,
  unreportedNegativeStorageKeys,
} from "./certifications.js";
import { form8933Copies, LINE_10, passThroughCopy } from "./copies.js";
import type { Form8933FilingInfo } from "./filingInfo.js";
import { PAGE_4, sectionMElectionWaits } from "./partIII.js";

/* Form 4255 Part I line 2a takes line 10 in column (h) (irs-8933-inst-2025::sec::line-10::b01). */
export const FORM_4255_LINE_2A_KEY = makeCreditRecaptureLineFactKey("2a");

/* Every carbon oxide fact that files Form 8933: a facility, an election, a recapture or a certification. */
function carbonOxideFactKeys(inputs: ResolverInputs): string[] {
  const facts = inputs.facts;
  return [
    ...getCarbonOxideFacilityFacts(facts),
    ...getCarbonOxideElectionFacts(facts),
    ...getCarbonOxideRecaptureFacts(facts),
    ...getCarbonOxideStorageOwnerFacts(facts),
    ...filedOperatorFacts(inputs),
    ...filedUtilizationFacts(inputs),
  ].map((fact) => fact.key);
}

/*
 * Who files: "If you capture qualified carbon oxide to get the credit, you
 * must file Form 8933 ... Similarly, if you dispose of, inject, or utilize
 * qualified carbon oxide, you must also file Form 8933"
 * (irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b01, b02).
 * A taxpayer whose only credit comes from a partnership or S corporation
 * "aren't required to complete or file this form. Instead, report this
 * credit directly on line 1x in Part III of Form 3800" (general-instructions::b02),
 * so a K-1 credit alone files no Form 8933. The explicit decision still wins.
 */
export function form8933MustFile(inputs: ResolverInputs) {
  const keys = carbonOxideFactKeys(inputs);
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8933",
    fallbacks: [
      {
        rule: `fallback: ${keys.length} carbon oxide capture, storage, election or recapture fact(s)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
}

/*
 * The copies of a return that files the form; none when it does not. A form
 * the decision files with no carbon oxide fact is the pass-through form with
 * every K-1 credit, or one blank form.
 */
export function filedForm8933Copies(inputs: ResolverInputs): FormCopy[] {
  if (form8933MustFile(inputs).value !== true) return [];
  const copies = form8933Copies(inputs);
  if (copies.length > 0) return copies;
  const passThrough = passThroughCopy(inputs);
  return passThrough === undefined ? [] : [passThrough];
}

/* Line 10 of every copy, added: the credit recaptured. */
const line10Total = (copies: ReadonlyArray<FormCopy>): number =>
  sum(...copies.map((copy) => copy.cells[`${PAGE_4}${LINE_10}`]));

/*
 * Form 4255 takes line 10 from its own line 2a fact (otherRecapture), and its
 * column (h) is the increase in tax plus the carryover reduction. The answer
 * carries line 10 only when that column (h) is line 10's amount.
 */
function line2aCarriesLine10(inputs: ResolverInputs, line10: number): boolean {
  const fact = inputs.factByKey.get(FORM_4255_LINE_2A_KEY) as
    CreditRecaptureLineFactValue | undefined;
  const other = fact?.otherRecapture;
  if (other === undefined) return false;
  return roundDollars(other.increaseInTax + (other.carryoverReduction ?? 0)) === line10;
}

/*
 * A facility waits while its prevailing wage answer (line 33) is missing: the
 * facility fact is listed again. A facility's increased credit waits for its
 * Form 7220: that fact is listed (form7220.ts). Line 10 waits while Schedule A, B or C
 * certifies a negative volume and no Schedule D answer is on the return: the
 * Schedule D fact is asked (certifications.ts). A recapture on line 10 waits for the Form
 * 4255 line 2a answers (columns (a) to (f) come from the earlier years), and
 * waits again while that answer's column (h) is not line 10's amount. A
 * facility that a Form 3468 Section M property shares waits for that
 * property's section 48(a)(15) answer: the property fact is asked.
 */
export function resolve8933Info(inputs: ResolverInputs): Form8933FilingInfo {
  const mustFile = form8933MustFile(inputs);
  const filed = { mustFile: { "form-8933": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8933": [] } };
  const copies = filedForm8933Copies(inputs);
  const missing = [
    ...copies.filter((copy) => copy.waiting).map((copy) => copy.key),
    ...copies.flatMap((copy) => copy.form7220Wait ?? []),
    ...unreportedNegativeStorageKeys(inputs),
    ...sectionMElectionWaits(inputs),
  ];
  const line10 = line10Total(copies);
  if (line10 > 0 && !line2aCarriesLine10(inputs, line10)) {
    missing.push(FORM_4255_LINE_2A_KEY);
  }
  return {
    ...filed,
    missingInputs: { "form-8933": missing },
    form8933Copies: copies.length > 0 ? copies : undefined,
  };
}
