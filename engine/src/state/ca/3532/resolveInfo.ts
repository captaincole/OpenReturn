import {
  claimantOf,
  HEAD_OF_HOUSEHOLD_KEYS,
  isCaHohMaritalStatus,
  isTaxpayersQualifyingChild,
  passesGrossIncomeTest,
  type LivedWithSpousePeriod,
} from "../../../facts/index.js";
import {
  californiaFilingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { files540TwoEZ } from "../540-2ez/mustFile.js";
import { files540NR, MUST_FILE_540NR_KEY } from "../540nr/mustFile.js";
import type { Form3532FilingInfo } from "./filingInfo.js";
import {
  asksLines3aAnd3b,
  daysLivedWithTaxpayer,
  findQualifyingPerson,
  fullTimeStudentUnder24,
  qualifyingPersonGap,
  TAX_YEAR,
  type QualifyingPerson,
} from "./qualifyingPerson.js";

/*
 * ca-3532-inst-2025::sec::general-information::b02: "California requires taxpayers
 * who use head of household (HOH) filing status to file form FTB 3532 ... Attach
 * the completed form FTB 3532 to your Form 540 ... if you claim HOH filing status."
 * The form files with Form 540, Form 540 2EZ or Form 540NR (law audit
 * 540nr-F23) when the California filing status is head of household. That status is the federal one unless the filing states another
 * (a registered domestic partner: federal head of household, California
 * married/RDP, facts/kinds/caRdp.ts).
 */
export function resolve3532Info(inputs: ResolverInputs): Form3532FilingInfo {
  /*
   * Form 540 2EZ too: "California requires taxpayers who use head of household filing status to file form FTB 3532" (ca-540-2ez-booklet-2025::sec::head-of-household::b02).
   * Form 540NR too: "Attach the completed form FTB 3532 to your Form 540 ... Form 540NR ... or Form 540 2EZ" (::b02).
   */
  const files540 =
    inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true ||
    files540TwoEZ(inputs) ||
    files540NR(inputs);
  const headOfHousehold = californiaFilingStatusOf(inputs) === "head_of_household";
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3532",
    fallbacks: [
      {
        rule: `fallback: Form 540, 540 2EZ or 540NR files (${files540}) with head of household status (${headOfHousehold})`,
        value: files540 && headOfHousehold,
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_ca_540",
          MUST_FILE_540NR_KEY,
          "decisions.scope.filing_status",
        ],
      },
    ],
  });
  const status = inputs.factByKey.get(HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus);
  const hohMaritalStatus = isCaHohMaritalStatus(status) ? status : undefined;
  const periods = inputs.factByKey.get(HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods);
  const livedWithSpousePeriods =
    Array.isArray(periods) && periods.length > 0 ? (periods as LivedWithSpousePeriod[]) : undefined;
  const qualifying = findQualifyingPerson(inputs);
  const claimant = claimantOf(inputs);
  const person: QualifyingPerson | undefined = qualifying.person
    ? {
        ...qualifying.person,
        isQualifyingChild: isTaxpayersQualifyingChild(
          qualifying.person.dependent,
          TAX_YEAR,
          claimant,
        ),
      }
    : undefined;
  const eligibilityGap = person
    ? qualifyingPersonGap(person.dependent, hohMaritalStatus, inputs)
    : undefined;
  const info: Form3532FilingInfo = {
    hohMaritalStatus,
    livedWithSpousePeriods,
    hohQualifyingPerson: person,
    hohQualifyingPersonGap: qualifying.gap ?? eligibilityGap,
  };
  return {
    mustFile: { "form-3532": resolution },
    missingInputs: {
      "form-3532": resolution.value === true ? missingAnswers(info, qualifying.waits) : [],
    },
    ...info,
  };
}

/*
 * The answers the form waits for: line 1, the line 1f periods, which dependent is
 * the qualifying person, and that person's answers for lines 3a–5. A person's
 * missing answer lists the dependent fact, which Cade records again in full.
 */
function missingAnswers(info: Form3532FilingInfo, personWaits: boolean): string[] {
  const person = info.hohQualifyingPerson;
  return [
    ...missingInputs({
      [HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus]: info.hohMaritalStatus,
      ...(info.hohMaritalStatus === "married_lived_together"
        ? { [HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods]: info.livedWithSpousePeriods }
        : {}),
      ...(personWaits ? { [HEAD_OF_HOUSEHOLD_KEYS.qualifyingPerson]: undefined } : {}),
    }),
    ...(person && !info.hohQualifyingPersonGap && personAnswersMissing(person, info)
      ? [person.factKey]
      : []),
  ];
}

function personAnswersMissing(person: QualifyingPerson, info: Form3532FilingInfo): boolean {
  const { dependent, isQualifyingChild } = person;
  const asks3a3b = asksLines3aAnd3b(dependent);
  return (
    asks3a3b === undefined ||
    (asks3a3b &&
      (fullTimeStudentUnder24(dependent) === undefined ||
        dependent.permanentlyDisabled === undefined)) ||
    dependent.grossIncome === undefined ||
    (isQualifyingChild === false && passesGrossIncomeTest(dependent) === undefined) ||
    (info.hohMaritalStatus !== undefined &&
      daysLivedWithTaxpayer(dependent, info.hohMaritalStatus) === undefined)
  );
}
