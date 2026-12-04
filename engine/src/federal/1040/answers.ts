/*
 * The stated answers Form 1040 reads beyond the ones resolve1040Info already
 * holds: the header boxes, the elections on lines 1i to 6c, line 12a and 12c,
 * line 26's former spouse, line 28's opt-out, lines 35b to 36, the third party
 * designee, the Identity Protection PINs and the paid preparer. Each fact kind
 * says why it has no document. Two answers are asked when the return reaches
 * them: line 36's amount when not all of the overpayment is refunded, and the
 * line 1i election when a W-2 shows nontaxable combat pay.
 */

import { bornBeforeJan2_1961 } from "../../birthDate.js";
import {
  BLINDNESS_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HEALTH_COVERAGE_KEYS,
  CHILD_UNEARNED_INCOME_KEYS,
  CLEAN_VEHICLE_KEYS,
  EIC_KEYS,
  FEDERAL_RETURN_KEYS,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
  getForm1098TFactKeys,
  getRefundDepositFacts,
  hasDistributionCode,
  isRetirementDistributionFactKey,
  isW2FactKey,
  type ForeignAddressFactValue,
  type Form1098TFactValue,
  type OtherNotationFactValue,
  type RetirementDistributionFactValue,
  type ReturnPreparerFactValue,
  type ThirdPartyDesigneeFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  num,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { injuredSpouseFiles } from "../8888/resolveInfo.js";
import type { Form1040Answers } from "./filingInfo.js";

/* W-2 box 12 code Q: "Nontaxable combat pay" (irs-1040s8-inst-2025::sec::line-18b::b01). */
const COMBAT_PAY_CODE = "Q";
/* Form 1099-R box 7 code Y: a qualified charitable distribution (irs-1099r-inst-2025::sec::what-s-new::b01). */
const QCD_CODE = "Y";

const boolean = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

const record = <T>(inputs: ResolverInputs, key: string): T | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null ? (value as T) : undefined;
};

function nontaxableCombatPay(inputs: ResolverInputs): number | undefined {
  const entries = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap((row) => (row.value as W2FactValue).box12 ?? [])
    .filter((entry) => entry.code.toUpperCase() === COMBAT_PAY_CODE);
  return entries.length === 0 ? undefined : sum(...entries.map((entry) => entry.amount));
}

/*
 * Line 16's education credit recapture is asked when a Form 1098-T shows box 4,
 * "reimbursements or refunds of qualified tuition and related expenses made in
 * 2025 that relate to payments received that were reported for any prior year"
 * (irs-1098et-inst-2025::sec::box-4-adjustments-made-for-a-prior-year::b01): "You
 * may owe this tax if you claimed an education credit in an earlier year, and
 * either tax-free educational assistance or a refund of qualified expenses was
 * received in 2025 for the student" (irs-1040-inst-2025::sec::line-16::b01).
 * Box 6 (a smaller scholarship of an earlier year) can only raise that year's
 * credit, so it asks nothing here.
 */
function priorYearTuitionRefund(inputs: ResolverInputs): boolean {
  return getForm1098TFactKeys(inputs.facts).some(
    (key) => sum((inputs.factByKey.get(key) as Form1098TFactValue | undefined)?.box4) > 0,
  );
}

/*
 * Lines 35b–35d hold one account; "If you want ... more than one account", Form
 * 8888 (refundDeposit.ts). With Form 8379 the refund goes to one account only
 * (irs-1040-inst-2025::sec::benefits-of-direct-deposit::b03): account 1, the
 * first the taxpayer stated (8888/QUESTIONS.md).
 */
function singleRefundAccount(inputs: ResolverInputs) {
  const accounts = getRefundDepositFacts(inputs.factByKey);
  if (accounts.length === 1) return accounts[0].value;
  return accounts.length > 1 && injuredSpouseFiles(inputs) ? accounts[0].value : undefined;
}

function headerAnswers(inputs: ResolverInputs) {
  const keys = FEDERAL_RETURN_KEYS;
  return {
    filedPursuant91002: boolean(inputs, keys.filedPursuant91002),
    combatZone: text(inputs, keys.combatZone),
    otherNotation: record<OtherNotationFactValue>(inputs, keys.otherNotation),
    foreignAddress: record<ForeignAddressFactValue>(inputs, RETURN_HEADER_KEYS.foreignAddress),
    presidentialCampaignTaxpayer: boolean(inputs, keys.presidentialCampaignTaxpayer),
    presidentialCampaignSpouse: boolean(inputs, keys.presidentialCampaignSpouse),
  };
}

/*
 * The people with a 1099-R that shows code Y, a qualified charitable
 * distribution (irs-1099r-inst-2025::sec::what-s-new::b01). The form does not
 * say how much of box 1 was the QCD, so each one's stated QCD is asked.
 */
function qcdCodedOwners(inputs: ResolverInputs): Array<"taxpayer" | "spouse"> {
  const owners = factsInCategory(inputs, "retirement")
    .filter((row) => isRetirementDistributionFactKey(row.key))
    .map((row) => row.value as RetirementDistributionFactValue)
    .filter((distribution) => hasDistributionCode(distribution, [QCD_CODE]))
    .map((distribution) => distribution.owner ?? "taxpayer");
  return [...new Set(owners)];
}

function incomeAnswers(inputs: ResolverInputs) {
  const keys = FEDERAL_RETURN_KEYS;
  return {
    qcdCodedOwners: qcdCodedOwners(inputs),
    householdEmployeeWages: num(inputs, keys.householdEmployeeWages),
    medicaidWaiverPayments: num(inputs, keys.medicaidWaiverPayments),
    combatPayElection: boolean(inputs, keys.combatPayElection),
    nontaxableCombatPay: nontaxableCombatPay(inputs),
    qcd: { taxpayer: num(inputs, keys.qcdTaxpayer), spouse: num(inputs, keys.qcdSpouse) },
    psoPremiums: {
      taxpayer: num(inputs, keys.psoPremiumsTaxpayer),
      spouse: num(inputs, keys.psoPremiumsSpouse),
    },
    lumpSumElection: boolean(inputs, keys.lumpSumElection),
  };
}

/* A yes to any of the answers is a yes; no yes and one no is a no. */
function anyYes(answers: Array<boolean | undefined>): boolean | undefined {
  if (answers.includes(true)) return true;
  return answers.includes(false) ? false : undefined;
}

/*
 * Line 12a: "If you or your spouse (if you are married and filing a joint
 * return) can be claimed as a dependent on someone else’s return, check the
 * appropriate box(es)" (irs-1040-inst-2025::sec::tax-and-credits::b01). Form
 * 1040 asks no question of its own (QUESTIONS.md, proposals); it reads the
 * same question where another form asks it: Form 540's for each person
 * (caDependentOfAnother.ts), Form 8615's for the child who files
 * (child_unearned_income.claimable_as_dependent), Form 8936's and Form 3853's
 * (someone can claim the taxpayer), and two that name "you, or your spouse if
 * filing jointly", so they are the taxpayer's only when the return is not
 * joint: the EIC's (as Form 8862 line 11a reads it) and Schedule 1 line 21's
 * (student_loan.claimed_as_dependent; a person claimed can be claimed).
 * Form 8889 reads the same answers: a dependent is not an eligible individual.
 */
export function claimable(inputs: ResolverInputs) {
  const joint =
    inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly";
  return {
    claimableTaxpayer: anyYes([
      boolean(inputs, CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer),
      boolean(inputs, CHILD_UNEARNED_INCOME_KEYS.claimableAsDependent),
      boolean(inputs, CLEAN_VEHICLE_KEYS.claimableAsDependent),
      boolean(inputs, CA_HEALTH_COVERAGE_KEYS.claimableAsDependent),
      joint ? undefined : boolean(inputs, EIC_KEYS.claimableAsDependent),
      joint ? undefined : boolean(inputs, STUDENT_LOAN_KEYS.claimedAsDependent),
    ]),
    claimableSpouse: boolean(inputs, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse),
  };
}

export function form1040Answers(inputs: ResolverInputs): Form1040Answers {
  const keys = FEDERAL_RETURN_KEYS;
  return {
    ...headerAnswers(inputs),
    ...incomeAnswers(inputs),
    ...claimable(inputs),
    ...dualStatus(inputs),
    separateSpouseNoIncome: boolean(inputs, SPOUSE_KEYS.noIncomeNoReturn),
    deductionQuestions: deductionQuestions(inputs),
    formerSpouseSsn: text(inputs, keys.formerSpouseSsn),
    educationCreditRecapture: num(inputs, keys.educationCreditRecapture),
    priorYearTuitionRefund: priorYearTuitionRefund(inputs),
    declineAdditionalChildTaxCredit: boolean(inputs, keys.declineAdditionalChildTaxCredit),
    appliedTo2026EstimatedTax: num(inputs, keys.appliedTo2026EstimatedTax),
    refundAccount: singleRefundAccount(inputs),
    thirdPartyDesignee: record<ThirdPartyDesigneeFactValue>(inputs, keys.thirdPartyDesignee),
    ipPinTaxpayer: text(inputs, keys.ipPinTaxpayer),
    ipPinSpouse: text(inputs, keys.ipPinSpouse),
    preparer: record<ReturnPreparerFactValue>(inputs, RETURN_PREPARER_KEY),
  };
}

/*
 * The answers asked when the return reaches them: line 36's amount when the
 * full overpayment is not refunded (decisions.refund.refund_full_overpayment_federal
 * false), the line 1i election when a W-2 shows nontaxable combat pay, and a
 * person's QCD when their 1099-R shows code Y.
 */
export function askedAnswers(
  found: Form1040Answers,
  refundFullOverpayment: boolean | undefined,
): Record<string, unknown> {
  return {
    ...(refundFullOverpayment === false
      ? { [FEDERAL_RETURN_KEYS.appliedTo2026EstimatedTax]: found.appliedTo2026EstimatedTax }
      : {}),
    ...(found.nontaxableCombatPay !== undefined
      ? { [FEDERAL_RETURN_KEYS.combatPayElection]: found.combatPayElection }
      : {}),
    ...Object.fromEntries(found.qcdCodedOwners.map((owner) => [QCD_KEYS[owner], found.qcd[owner]])),
    ...(found.priorYearTuitionRefund
      ? { [FEDERAL_RETURN_KEYS.educationCreditRecapture]: found.educationCreditRecapture }
      : {}),
    ...found.deductionQuestions,
  };
}

/*
 * Line 12d on a separate return: the spouse's boxes count when the spouse had
 * no income and files no return (irs-1040-inst-2025::sec::line-12d::b01). Asked
 * only when the spouse does not itemize and could check a box (not known to be
 * under 65, or blind); with a yes, the spouse's date of birth is asked too.
 */
function separateSpouseQuestions(inputs: ResolverInputs): Record<string, unknown> {
  if (filingStatusOf(inputs) !== "married_filing_separately") return {};
  if (inputs.factByKey.get(SPOUSE_KEYS.itemizesSeparately) !== false) return {};
  const spouseDob = text(inputs, SPOUSE_KEYS.dob);
  const spouseBlind = inputs.factByKey.get(BLINDNESS_KEYS.spouse) === true;
  if (bornBeforeJan2_1961(spouseDob) === false && !spouseBlind) return {};
  const noIncome = boolean(inputs, SPOUSE_KEYS.noIncomeNoReturn);
  return {
    [SPOUSE_KEYS.noIncomeNoReturn]: noIncome,
    ...(noIncome === true ? { [SPOUSE_KEYS.dob]: spouseDob } : {}),
  };
}

/*
 * Line 12c: "If you were a dual-status alien, check the box on line 12c"
 * (irs-1040-inst-2025::sec::line-12c::b01), and the standard deduction is zero
 * (::line-12c-2::b01; section 63(c)(6)(B)). The stated answer decides. Without
 * one, the EIC's answer "you or your spouse were a nonresident alien for any
 * part of 2025" is the taxpayer's on a single return, so it checks the box. On
 * a head of household, separate or surviving spouse return it may be the
 * spouse's, so the dual-status answer is asked and line 12e waits. A joint
 * return with a nonresident spouse is filed under the choice to be taxed as
 * residents, which keeps the box blank (::line-12c::b01).
 */
function dualStatus(inputs: ResolverInputs) {
  const stated = boolean(inputs, FEDERAL_RETURN_KEYS.dualStatusAlien);
  const status = filingStatusOf(inputs);
  const nonresident = boolean(inputs, EIC_KEYS.nonresidentAlien) === true;
  const notJoint = status !== undefined && status !== "married_filing_jointly";
  const inferred = stated === undefined && nonresident && status === "single";
  return {
    dualStatusAlien: inferred ? true : stated,
    dualStatusAlienWaits: stated === undefined && nonresident && notJoint && status !== "single",
  };
}

/* The answers lines 12c to 12e ask only when the return reaches them. */
function deductionQuestions(inputs: ResolverInputs): Record<string, unknown> {
  const dualStatusAsked = dualStatus(inputs).dualStatusAlienWaits
    ? { [FEDERAL_RETURN_KEYS.dualStatusAlien]: undefined }
    : {};
  return { ...dualStatusAsked, ...separateSpouseQuestions(inputs) };
}

const QCD_KEYS = {
  taxpayer: FEDERAL_RETURN_KEYS.qcdTaxpayer,
  spouse: FEDERAL_RETURN_KEYS.qcdSpouse,
} as const;
