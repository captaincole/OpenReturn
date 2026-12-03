/*
 * Schedule 1 answers the taxpayer states (facts/kinds/otherIncome.ts and
 * adjustments.ts), and the W-2 box 12 code H contributions, as filing-info slots.
 */

import {
  ADJUSTMENT_KEYS,
  LAST_PRE_2019_AGREEMENT_DATE,
  OTHER_INCOME_KEYS,
  readOtherIncomeItems,
  readTraditionalIraFact,
  SPOUSE_KEYS,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import {
  factsInCategory,
  missingInputs,
  num,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import { needsPub590AWorksheets } from "./pub590a.js";

/* W-2 box 12 code H: elective deferrals to a section 501(c)(18)(D) plan (line 24f). */
export const SECTION_501C18D_CODE = "H";
/* irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01: age 50 or older at the end of 2025. */
const BORN_BEFORE_FOR_AGE_50 = 1976;

/*
 * Lines 2a and 19a: an agreement entered into on or before December 31, 2018,
 * unless changed after that date to say alimony is not income
 * (irs-1040-inst-2025::sec::lines-2a-and-2b::b01). Undefined while an answer is missing.
 */
function alimonyCounts(date: string | undefined, excludes: unknown): boolean | undefined {
  if (date === undefined) return undefined;
  if (date > LAST_PRE_2019_AGREEMENT_DATE) return false;
  return typeof excludes === "boolean" ? !excludes : undefined;
}

const yearOf = (dob: string | undefined): number | undefined => {
  if (!dob) return undefined;
  const parts = dob.includes("-") ? dob.split("-") : dob.split("/");
  const year = Number(dob.includes("-") ? parts[0] : parts[2]);
  return Number.isFinite(year) ? year : undefined;
};

function w2s(inputs: ResolverInputs): W2FactValue[] {
  return factsInCategory(inputs, "wages").map((row) => row.value as W2FactValue);
}

const box12Total = (w2: W2FactValue, code: string): number =>
  sum(...(w2.box12 ?? []).filter((entry) => entry.code === code).map((entry) => entry.amount));

/*
 * IRA Deduction Worksheet line 8: box 1 less the nonqualified plan income in it,
 * "shown in (a) box 11 of your Form W-2, (b) box 12 of your Form W-2 with code
 * Z" (irs-1040-inst-2025::sec::use-the-ira-deduction-worksheet-to::b01, ::b02;
 * usc-26-2025::sec::s219::f-1), plus nontaxable combat pay (box 12 code Q).
 * Never below 0 for one W-2.
 */
const iraCompensationOf = (w2: W2FactValue): number =>
  atLeast(0, w2.box1 - (w2.box11 ?? 0) - box12Total(w2, "Z")) + box12Total(w2, "Q");

/* usc-26-2025::sec::s219::b-3: "the lesser of— (A) $7,000, or (B) an amount equal to 25 percent of the compensation". */
const SECTION_501C18_LIMIT = 7000;
const SECTION_501C18_COMPENSATION_RATE = 0.25;

/*
 * Line 24f: each person's code H deferrals, at most "the lesser of— (A) $7,000,
 * or (B) an amount equal to 25 percent of the compensation (as defined in
 * section 415(c)(3)) includible in the individual's gross income"
 * (usc-26-2025::sec::s219::b-3; irs-pub-525-2025::sec::elective-deferrals::b05,
 * ::b09: "You may deduct the amount deferred subject to the limits that apply").
 * The compensation is box 1 of the W-2s that show code H: section 415(c)(3)
 * counts "the compensation of the participant from the employer", and box 1
 * holds the code H amount ("Be sure to include this amount in box 1",
 * irs-w2w3-inst-2025::sec::specific-instructions-for-form-w-2::b29). The
 * spouse's W-2s count on a joint return only. Undefined with no code H.
 */
function section501c18dDeduction(inputs: ResolverInputs): number | undefined {
  const joint =
    inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly";
  const withCodeH = w2s(inputs).filter(
    (w2) =>
      (joint || (w2.owner ?? "taxpayer") === "taxpayer") &&
      (w2.box12 ?? []).some((entry) => entry.code === SECTION_501C18D_CODE),
  );
  if (withCodeH.length === 0) return undefined;
  const allowedFor = (owner: "taxpayer" | "spouse") => {
    const own = withCodeH.filter((w2) => (w2.owner ?? "taxpayer") === owner);
    const deferred = sum(...own.map((w2) => box12Total(w2, SECTION_501C18D_CODE)));
    const compensation = sum(...own.map((w2) => w2.box1));
    const limit = Math.min(SECTION_501C18_LIMIT, compensation * SECTION_501C18_COMPENSATION_RATE);
    return Math.min(deferred, atLeast(0, limit));
  };
  return sum(allowedFor("taxpayer"), allowedFor("spouse"));
}

/*
 * The taxpayer's IRA Deduction Worksheet answers (one column: the taxpayer's
 * IRA). Line 1a: a plan at work (W-2 box 13) or a self-employed SEP, SIMPLE or
 * qualified plan.
 */
export function iraAnswers(inputs: ResolverInputs) {
  const ira = readTraditionalIraFact(inputs.factByKey, "taxpayer");
  const ownW2s = w2s(inputs).filter((w2) => (w2.owner ?? "taxpayer") === "taxpayer");
  const birthYear = yearOf(text(inputs, "identity.dob"));
  return {
    iraContributions: ira?.contributions,
    iraNondeductibleContributions: ira?.nondeductibleContributions,
    iraCoveredByPlan:
      ownW2s.some((w2) => w2.box13?.retirementPlan === true) ||
      (num(inputs, ADJUSTMENT_KEYS.selfEmployedPlanDeduction) ?? 0) > 0,
    iraAge50OrOlder: birthYear === undefined ? undefined : birthYear < BORN_BEFORE_FOR_AGE_50,
    iraWages: sum(...ownW2s.map(iraCompensationOf)),
    iraAdoptionBenefits: ownW2s.some((w2) => (w2.box12 ?? []).some((entry) => entry.code === "T")),
    livedApartAllYear: inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear) as boolean | undefined,
  };
}

/*
 * The answers lines 2a and 19a wait on: the agreement's date, and for an
 * agreement made before 2019, whether it was changed to exclude alimony.
 */
function alimonyAgreementAnswers(
  inputs: ResolverInputs,
  amount: number | undefined,
  dateKey: string,
  excludesKey: string,
): Record<string, unknown> {
  if (amount === undefined) return {};
  const date = text(inputs, dateKey);
  const beforeChange = date !== undefined && date <= LAST_PRE_2019_AGREEMENT_DATE;
  return {
    [dateKey]: date,
    ...(beforeChange ? { [excludesKey]: inputs.factByKey.get(excludesKey) } : {}),
  };
}

export function schedule1Answers(inputs: ResolverInputs): Schedule1FilingInfo {
  const receivedDate = text(inputs, OTHER_INCOME_KEYS.alimonyReceivedAgreementDate);
  const paidDate = text(inputs, ADJUSTMENT_KEYS.alimonyPaidAgreementDate);
  const alimonyReceived = num(inputs, OTHER_INCOME_KEYS.alimonyReceived);
  const alimonyPaid = num(inputs, ADJUSTMENT_KEYS.alimonyPaid);
  const answers = iraAnswers(inputs);
  return {
    alimonyReceived,
    alimonyReceivedTaxable: alimonyCounts(
      receivedDate,
      inputs.factByKey.get(OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes),
    ),
    alimonyReceivedAgreementDate: receivedDate,
    juryDutyPay: num(inputs, OTHER_INCOME_KEYS.juryDutyPay),
    prizesAndAwards: num(inputs, OTHER_INCOME_KEYS.prizesAndAwards),
    stockOptions: num(inputs, OTHER_INCOME_KEYS.stockOptions),
    otherIncomeItems: readOtherIncomeItems(inputs.factByKey.get(OTHER_INCOME_KEYS.otherItems)),
    selfEmployedPlanDeduction: num(inputs, ADJUSTMENT_KEYS.selfEmployedPlanDeduction),
    alimonyPaid,
    alimonyPaidDeductible: alimonyCounts(
      paidDate,
      inputs.factByKey.get(ADJUSTMENT_KEYS.alimonyPaidAgreementExcludes),
    ),
    alimonyPaidAgreementDate: paidDate,
    alimonyRecipientSsn: text(inputs, ADJUSTMENT_KEYS.alimonyRecipientSsn),
    juryDutyPayToEmployer: num(inputs, ADJUSTMENT_KEYS.juryDutyPayToEmployer),
    reforestation: num(inputs, ADJUSTMENT_KEYS.reforestation),
    tradeActBenefitRepayment: num(inputs, ADJUSTMENT_KEYS.tradeActBenefitRepayment),
    section501c18dContributions: section501c18dDeduction(inputs),
    discriminationClaimFees: num(inputs, ADJUSTMENT_KEYS.discriminationClaimFees),
    whistleblowerAwardFees: num(inputs, ADJUSTMENT_KEYS.whistleblowerAwardFees),
    ...answers,
    pub590aWorksheets: needsPub590AWorksheets(inputs),
    missingInputs: {
      "schedule-1": missingInputs({
        ...alimonyAgreementAnswers(
          inputs,
          alimonyReceived,
          OTHER_INCOME_KEYS.alimonyReceivedAgreementDate,
          OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes,
        ),
        ...alimonyAgreementAnswers(
          inputs,
          alimonyPaid,
          ADJUSTMENT_KEYS.alimonyPaidAgreementDate,
          ADJUSTMENT_KEYS.alimonyPaidAgreementExcludes,
        ),
        ...(alimonyPaid !== undefined
          ? {
              [ADJUSTMENT_KEYS.alimonyRecipientSsn]: text(
                inputs,
                ADJUSTMENT_KEYS.alimonyRecipientSsn,
              ),
            }
          : {}),
        ...((answers.iraContributions ?? 0) > 0 &&
        inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_separately"
          ? { [SPOUSE_KEYS.livedApartAllYear]: answers.livedApartAllYear }
          : {}),
        ...((answers.iraContributions ?? 0) > 0
          ? { "identity.dob": text(inputs, "identity.dob") }
          : {}),
      }),
    },
  };
}
