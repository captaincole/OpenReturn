/*
 * Whether a dependent fact is the taxpayer's qualifying child, a qualifying
 * relative, or no dependent, and which credit box of row (7) it earns. One
 * source for the Dependents table, Schedule 8812 and every form that counts
 * the claimed dependents. The tests follow the 1040 instructions, Who
 * Qualifies as Your Dependent (irs-1040-inst-2025::sec::who-qualifies-as-your::b01,
 * ::b02, ::is-your-qualifying-relative::b01, ::b02), and section 152.
 */

import { birthMonthIn, bornEarlier } from "../../birthDate.js";
import { ssnOf } from "../../values.js";
import {
  ageAtYearEnd,
  form8332ReleaseApplies,
  getDependentFacts,
  isClaimedDependent,
  isQualifyingChildRelationship,
  livedWithTaxpayerOverHalfYear,
  normalizeRelationship,
  passesQualifyingChildAgeTest,
  type DependentFact,
  type DependentFactValue,
} from "./dependents.js";
import { multipleSupportHolds } from "./multipleSupport.js";
import {
  failsAgreementDependencyTests,
  livedWithTaxpayerAllYear,
  passesGrossIncomeTest,
  passesRelativeRelationshipTest,
} from "./qualifyingRelative.js";
import { SPOUSE_KEYS } from "./spouse.js";
import { filerSsnNotValid, hasWorkValidSsn } from "./workValidSsn.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Booleans: the number in identity.ssn (or the spouse's) is an ITIN, not an
 * SSN. "An ITIN ... is a nine-digit number that always starts with the number
 * 9" (ca-540-inst-2025::sec::social-security-number-ssn-or-individual-taxpayer-identification-number-itin::b01),
 * and the made-up SSNs of the test returns start with 9 too, so the number
 * alone does not say which. Asked only for a number that starts with 9, while
 * a child's credit depends on it (the child tax credit needs a filer's SSN).
 */
export const FILER_ITIN_KEYS = {
  taxpayer: "identity.ssn_is_itin",
  spouse: "identity.spouse.ssn_is_itin",
} as const;

/* The filers who claim the dependents: their dates of birth and SSNs or ITINs, and whether the return is joint. */
export interface Claimant {
  joint: boolean;
  dob?: string;
  spouseDob?: string;
  ssn?: string;
  spouseSsn?: string;
  /* FILER_ITIN_KEYS: the number is an ITIN. */
  itin?: boolean;
  spouseItin?: boolean;
  /* FILER_SSN_NOT_VALID_KEYS: the SSN is not valid for employment, or was issued after the due date. */
  ssnNotValid?: boolean;
  spouseSsnNotValid?: boolean;
}

const flag = (value: unknown) => (typeof value === "boolean" ? value : undefined);

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

/* The claimant from the identity facts and the filing status decision. */
export function claimantOf(inputs: {
  factByKey: ReadonlyMap<string, unknown>;
  decisionByKey: ReadonlyMap<string, unknown>;
}): Claimant {
  const facts = inputs.factByKey;
  return {
    joint: inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly",
    dob: text(facts.get("identity.dob")),
    spouseDob: text(facts.get(SPOUSE_KEYS.dob)),
    ssn: text(facts.get("identity.ssn")),
    spouseSsn: text(facts.get(SPOUSE_KEYS.ssn)),
    itin: flag(facts.get(FILER_ITIN_KEYS.taxpayer)),
    spouseItin: flag(facts.get(FILER_ITIN_KEYS.spouse)),
    ssnNotValid: filerSsnNotValid(facts, "taxpayer"),
    spouseSsnNotValid: filerSsnNotValid(facts, "spouse"),
  };
}

/*
 * "Under age 19 at the end of 2025 and younger than you (or your spouse if
 * filing jointly)" (irs-1040-inst-2025::sec::who-qualifies-as-your::b02);
 * for a permanently and totally disabled person "the requirements of
 * subparagraph (A) shall be treated as met" (usc-26-2025::sec::s152::c-3).
 * True when a filer who counts was born earlier; undefined while a date of
 * birth that decides it is missing.
 */
export function youngerThanClaimant(
  dependent: DependentFactValue,
  claimant: Claimant,
): boolean | undefined {
  if (dependent.permanentlyDisabled === true) return true;
  const filers = claimant.joint ? [claimant.dob, claimant.spouseDob] : [claimant.dob];
  const older = filers.map((filer) => bornEarlier(filer, dependent.dob));
  if (older.includes(true)) return true;
  return older.includes(undefined) ? undefined : false;
}

/* Residency: over half the year, or a Form 8332 release; undefined while the release answer is missing. */
function passesResidencyTest(dependent: DependentFactValue, taxYear: number): boolean | undefined {
  const lived = livedWithTaxpayerOverHalfYear(dependent, taxYear);
  if (lived !== false) return lived;
  return form8332ReleaseApplies(dependent);
}

/*
 * The taxpayer's qualifying child by the tests the fact answers: the
 * relationship, the age test, younger than the filer, and the residency test
 * or a Form 8332 release (irs-1040-inst-2025::sec::definitions-and-special-rules::b01).
 * The first failing test decides; with none failing, a missing answer waits.
 */
export function isTaxpayersQualifyingChild(
  dependent: DependentFactValue,
  taxYear: number,
  claimant: Claimant,
): boolean | undefined {
  if (!isQualifyingChildRelationship(dependent.relationship)) return false;
  const tests = [
    passesQualifyingChildAgeTest(dependent, taxYear),
    youngerThanClaimant(dependent, claimant),
    passesResidencyTest(dependent, taxYear),
  ];
  if (tests.includes(false)) return false;
  return tests.includes(undefined) ? undefined : true;
}

/*
 * A child by relationship and age who lived with the taxpayer half the year or
 * less with no Form 8332 release is the qualifying child of the person the
 * child lived with, when that person is a taxpayer: a qualifying relative is a
 * person "Who wasn't a qualifying child (see Step 1) of any taxpayer for 2025.
 * For this purpose, a person isn't a taxpayer if the person isn't required to
 * file a U.S. income tax return and either doesn't file such a return or files
 * only to get a refund" (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01).
 * The answer qualifyingChildOfAnotherTaxpayer says which; undefined while it waits.
 */
export function isOtherParentsQualifyingChild(
  dependent: DependentFactValue,
  taxYear: number,
): boolean | undefined {
  const livedElsewhere =
    form8332ReleaseApplies(dependent) === false &&
    passesQualifyingChildAgeTest(dependent, taxYear) === true &&
    isQualifyingChildRelationship(dependent.relationship) &&
    livedWithTaxpayerOverHalfYear(dependent, taxYear) === false;
  return livedElsewhere ? dependent.qualifyingChildOfAnotherTaxpayer : false;
}

/* The qualifying relative tests in the order the instructions list them; the first failing test decides. */
function isQualifyingRelative(dependent: DependentFactValue, taxYear: number): boolean | undefined {
  const otherTaxpayersChild = isOtherParentsQualifyingChild(dependent, taxYear);
  const tests = [
    otherTaxpayersChild === undefined ? undefined : !otherTaxpayersChild,
    passesRelativeRelationshipTest(dependent, taxYear),
    passesGrossIncomeTest(dependent),
  ];
  if (tests.includes(false)) return false;
  return tests.includes(undefined) ? undefined : true;
}

export type DependentStatus = "qualifying_child" | "qualifying_relative" | "not_dependent";

/* What the person is to this taxpayer; undefined while an answer the tests need is missing. */
export function dependentStatus(
  dependent: DependentFactValue,
  taxYear: number,
  claimant: Claimant,
): DependentStatus | undefined {
  const child = isTaxpayersQualifyingChild(dependent, taxYear, claimant);
  if (child === true) return "qualifying_child";
  const relative = isQualifyingRelative(dependent, taxYear);
  if (relative === false && child === false) return "not_dependent";
  if (relative === true) return child === undefined ? undefined : "qualifying_relative";
  return undefined;
}

/*
 * A qualifying relative claimed under a multiple support agreement is a
 * dependent only while the agreement holds (multipleSupportHolds): a failed
 * agreement leaves the taxpayer short of the support test. A stated answer
 * that fails the other tests of Form 2120 condition 4 leaves no dependent too
 * (failsAgreementDependencyTests). "The rules for
 * multiple support agreements ... don't apply to claiming an exemption for a
 * qualifying child" (irs-2120-form-2025::sec::omb-no-1545-0074::b02).
 */
function supportTestFails(
  fact: DependentFact,
  status: DependentStatus | undefined,
  facts: ReadonlyArray<FactRow>,
) {
  if (fact.dependent.multipleSupportAgreement !== true || status === "qualifying_child")
    return false;
  return (
    multipleSupportHolds(fact.dependentSlug, facts) === false ||
    failsAgreementDependencyTests(fact.dependent)
  );
}

/*
 * The dependents the return claims, in the order recorded: every dependent fact
 * but a child released to the noncustodial parent and a person who is no
 * dependent of this taxpayer ("The dependents you claim are those you list by
 * name and SSN in the Dependents section", irs-1040-inst-2025::sec::head-of-household::b03).
 * A person whose tests wait is listed; Schedule 8812 asks the answer.
 */
export function getClaimedDependentFacts(
  facts: ReadonlyArray<FactRow>,
  taxYear: number,
  claimant: Claimant,
): DependentFact[] {
  return getDependentFacts(facts).filter((fact) => {
    if (!isClaimedDependent(fact.dependent)) return false;
    const status = dependentStatus(fact.dependent, taxYear, claimant);
    return status !== "not_dependent" && !supportTestFails(fact, status, facts);
  });
}

/*
 * The claimant's answers the tests read that are missing: the dates of birth
 * ("younger than you") and the SSNs or ITINs, the spouse's on a joint return.
 * Schedule 8812 lists them while a dependent's credit waits.
 */
export function claimantMissingKeys(claimant: Claimant): string[] {
  const answers: Array<[string, unknown]> = [
    ["identity.dob", claimant.dob],
    ["identity.ssn", claimant.ssn],
    ...itinAnswer(FILER_ITIN_KEYS.taxpayer, claimant.ssn, claimant.itin),
    ...(claimant.joint
      ? [
          [SPOUSE_KEYS.dob, claimant.spouseDob] as [string, unknown],
          [SPOUSE_KEYS.ssn, claimant.spouseSsn] as [string, unknown],
          ...itinAnswer(FILER_ITIN_KEYS.spouse, claimant.spouseSsn, claimant.spouseItin),
        ]
      : []),
  ];
  return answers.filter(([, value]) => value === undefined).map(([key]) => key);
}

/* The ITIN answer, asked only for a number that starts with 9. */
function itinAnswer(
  key: string,
  raw: string | undefined,
  itin: boolean | undefined,
): Array<[string, unknown]> {
  return filerNumberKind(raw, itin) === "ask" ? [[key, undefined]] : [];
}

/*
 * What a filer's number is: "ssn"; "itin"; "ask" for a number that starts
 * with 9 with no answer saying which; undefined when the number is missing.
 * The EIC's Step 1, question 2 reads it too (schedule-eic/credit.ts).
 */
export function filerNumberKind(
  raw: string | undefined,
  itin: boolean | undefined,
): "ssn" | "itin" | "ask" | undefined {
  const digits = ssnOf(raw);
  if (digits === undefined) return undefined;
  if (!digits.startsWith("9") || itin === false) return "ssn";
  return itin === true ? "itin" : "ask";
}

const filerNumbers = (claimant: Claimant) =>
  claimant.joint
    ? [
        filerNumberKind(claimant.ssn, claimant.itin),
        filerNumberKind(claimant.spouseSsn, claimant.spouseItin),
      ]
    : [filerNumberKind(claimant.ssn, claimant.itin)];

/*
 * The filers' own numbers. "If you want to claim the child tax credit, you
 * must have a valid SSN ... If you are filing a joint return, only one spouse
 * is required to have a valid SSN ... The other spouse must have either an SSN
 * or ITIN" (irs-1040-inst-2025::sec::who-qualifies-as-your::b01), and for the
 * credit for other dependents "you, and your spouse if filing jointly, must
 * have either an SSN or ITIN" (::b02). "If you didn't have an SSN that is
 * valid for employment and issued before the due date of your 2025 return
 * (including extensions), you can't claim the child tax credit"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules::b14; section
 * 24(h)(7)): an SSN the filer's answer marks not valid
 * (FILER_SSN_NOT_VALID_KEYS, facts-2) is not the one valid SSN. Undefined
 * while a number or an answer is missing.
 *
 * DECISION (2026-12-10, by the author, facts-3): such an SSN still counts as a
 * number for the other spouse and for the credit for other dependents. The
 * answer joins "not valid for employment" and "issued after the due date"
 * (facts-2); for those two rules only the date matters: "The other spouse must
 * have either an SSN or ITIN, and it must have been issued on or before the
 * due date of the return" and "If you, or your spouse if filing jointly,
 * didn't have either an SSN or ITIN issued on or before the due date ..., you
 * can't claim the credit for other dependents"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules::b14). The engine
 * counts the number: a card marked "Not Valid for Employment" is the usual
 * case, and a return lists only a number already issued.
 */
function filersAllowChildTaxCredit(claimant: Claimant): boolean | undefined {
  const numbers = filerNumbers(claimant);
  const notValid = claimant.joint
    ? [claimant.ssnNotValid, claimant.spouseSsnNotValid]
    : [claimant.ssnNotValid];
  if (numbers.some((kind, index) => kind === "ssn" && notValid[index] !== true)) return true;
  return numbers.includes(undefined) || numbers.includes("ask") ? undefined : false;
}

/* Every filer has an SSN or ITIN; undefined while a number is missing. */
function filersHaveNumbers(claimant: Claimant): boolean | undefined {
  return filerNumbers(claimant).includes(undefined) ? undefined : true;
}

/* The relationships an adopted child is recorded under ("An adopted child is always treated as your own child"). */
const ADOPTED_CHILD_RELATIONSHIPS: ReadonlySet<string> = new Set([
  "son",
  "daughter",
  "child",
  "adopted son",
  "adopted daughter",
  "adopted child",
]);

/*
 * The citizen test of both credits: "The person was a U.S. citizen, U.S.
 * national, or U.S. resident alien" (irs-1040s8-inst-2025::sec::credits-for-qualifying-children::b02),
 * with the exception for an adopted child: "If you are a U.S. citizen or U.S.
 * national and your adopted child lived with you all year as a member of your
 * household in 2025, that child meets condition (3)" (::b03), and the same for
 * the child tax credit's Step 3, question 2 (irs-1040-inst-2025::sec::definitions-and-special-rules::b05).
 * The adoptedByCitizen answer is asked only for a child, not a citizen or
 * resident, who lived with the taxpayer all year. Undefined while an answer waits.
 */
function passesCitizenTest(dependent: DependentFactValue, taxYear: number): boolean | undefined {
  if (dependent.usCitizenOrResident !== false) return dependent.usCitizenOrResident;
  const couldBeAdopted =
    ADOPTED_CHILD_RELATIONSHIPS.has(normalizeRelationship(dependent.relationship)) &&
    livedWithTaxpayerAllYear(dependent, taxYear) === true;
  return couldBeAdopted ? dependent.adoptedByCitizen : false;
}

/*
 * The child's SSN for the child tax credit: "If your qualifying child was born
 * and died in 2025 and you do not have an SSN for the child, attach a copy of
 * the child's birth certificate, death certificate, or hospital records"
 * (irs-1040s8-inst-2025::sec::taxpayer-identification-number::b02; the 1040
 * prints "Died" in the SSN column, irs-1040-inst-2025::sec::definitions-and-special-rules::b14).
 * "If you have a qualifying child who does not have a valid SSN, you can't use
 * the child to claim the CTC or ACTC" (::taxpayer-identification-number::b01):
 * an SSN the dependent's answer marks not valid does not count (facts-2), and
 * the child gets the credit for other dependents instead (section 24(h)(4)(C);
 * facts-3).
 */
function hasChildSsn(dependent: DependentFactValue, taxYear: number): boolean {
  if (dependent.ssn !== undefined) return hasWorkValidSsn(dependent);
  return (
    birthMonthIn(dependent.dob, taxYear) !== undefined &&
    birthMonthIn(dependent.dateOfDeath, taxYear) !== undefined
  );
}

/* "none": a dependent who earns neither credit (no TIN, or not a citizen or resident). */
export type DependentCredit = "child_tax_credit" | "other_dependents" | "none";

/*
 * Which box in row (7) of the 1040 Dependents table the engine checks, from
 * irs-1040s8-inst-2025 "Credits for Qualifying Children" and "Credit for Other
 * Dependents (ODC)": the child tax credit needs a qualifying child under 17 at
 * the end of the year with an SSN, and a filer with an SSN; any other
 * dependent who is a U.S. citizen, national or resident alien with an SSN,
 * ITIN or ATIN gets the credit for other dependents. A child the taxpayer
 * released to the noncustodial parent earns neither credit here: only the
 * noncustodial parent claims them (irs-1040-inst-2025::sec::definitions-and-special-rules::b02).
 * Undefined while an answer the rule needs is unknown: the engine then waits
 * and asks, never assumes.
 */
export function dependentCredit(
  dependent: DependentFactValue,
  taxYear: number,
  claimant: Claimant,
): DependentCredit | undefined {
  if (!isClaimedDependent(dependent)) return "none";
  const status = dependentStatus(dependent, taxYear, claimant);
  if (status === "not_dependent") return "none";
  const age = ageAtYearEnd(dependent.dob, taxYear);
  const citizen = passesCitizenTest(dependent, taxYear);
  if (status === undefined || age === undefined || citizen === undefined) return undefined;
  if (!citizen) return "none";
  const child = status === "qualifying_child" && age < 17 && hasChildSsn(dependent, taxYear);
  const filersCtc = child ? filersAllowChildTaxCredit(claimant) : false;
  if (filersCtc === undefined || filersHaveNumbers(claimant) === undefined) return undefined;
  if (filersCtc) return "child_tax_credit";
  return dependent.ssn !== undefined || dependent.tin !== undefined ? "other_dependents" : "none";
}
