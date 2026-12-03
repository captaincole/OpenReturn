/*
 * The tests of a qualifying relative that the dependent fact answers (1040
 * instructions, Step 4, irs-1040-inst-2025::sec::is-your-qualifying-relative::b01;
 * section 152(d)): the person is a relative the instructions list or lived
 * with the taxpayer all year, and had gross income under the limit. Whether
 * the person is another taxpayer's qualifying child is in dependentStatus.ts;
 * the support test stays Cade's question (a multiple support agreement is
 * Form 2120's).
 */

import { birthMonthIn } from "../../birthDate.js";
import { normalizeRelationship, type DependentFactValue } from "./dependents.js";

/* "Who had gross income of less than $5,200 in 2025" (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01). */
export const QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT = 5200;

const MONTHS_IN_YEAR = 12;

/*
 * The relatives who need not live with the taxpayer, as the 1040 prints
 * them: "Son, daughter, stepchild, foster child, or a descendant of any of
 * them (for example, your grandchild)", "Brother, sister, half brother, half
 * sister, or a son or daughter of any of them (for example, your niece or
 * nephew)", "Father, mother, or an ancestor or sibling of either of them (for
 * example, your grandmother, grandfather, aunt, or uncle)" and "Stepbrother,
 * stepsister, stepfather, stepmother, son-in-law, daughter-in-law,
 * father-in-law, mother-in-law, brother-in-law, or sister-in-law"
 * (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01; section
 * 152(d)(2)). Narrower than a qualifying child's relationships: a sibling's
 * grandchild (a grandniece) is not one, "(E) A son or daughter of a brother
 * or sister" (usc-26-2025::sec::s152::d-2), and must live with the taxpayer
 * all year. A cousin is not one: "Your cousin must live with you all year"
 * (Pub 501).
 */
export const OTHER_RELATIVE_RELATIONSHIPS: ReadonlySet<string> = new Set([
  "son",
  "daughter",
  "child",
  "adopted son",
  "adopted daughter",
  "adopted child",
  "stepson",
  "stepdaughter",
  "stepchild",
  "foster child",
  "brother",
  "sister",
  "half brother",
  "half sister",
  "niece",
  "nephew",
  "father",
  "mother",
  "parent",
  "aunt",
  "uncle",
  "stepbrother",
  "stepsister",
  "stepfather",
  "stepmother",
  "stepparent",
  "son in law",
  "daughter in law",
  "father in law",
  "mother in law",
  "brother in law",
  "sister in law",
]);

/*
 * A descendant of a child or an ancestor of a parent, at any remove: "a
 * descendant of any of them" and "an ancestor ... of either of them". Written
 * "grandson" or with "great" before it as often as needed ("great great
 * grandmother").
 */
const LINEAL_RELATIONSHIPS: ReadonlySet<string> = new Set([
  "grandson",
  "granddaughter",
  "grandchild",
  "grandfather",
  "grandmother",
  "grandparent",
]);

const GREAT = "great ";

/* The relationship with each leading "great" taken off: "great great grandmother" → "grandmother". */
const withoutGreats = (relationship: string): string =>
  relationship.startsWith(GREAT) ? withoutGreats(relationship.slice(GREAT.length)) : relationship;

/* "Any other person (other than your spouse)": a spouse is never a qualifying relative (section 152(d)(2)(H)). */
const SPOUSE_RELATIONSHIPS: ReadonlySet<string> = new Set(["spouse", "husband", "wife"]);

export const isQualifyingRelativeRelationship = (relationship: string): boolean => {
  const normalized = normalizeRelationship(relationship);
  return (
    OTHER_RELATIVE_RELATIONSHIPS.has(normalized) ||
    LINEAL_RELATIONSHIPS.has(withoutGreats(normalized))
  );
};

/*
 * The months of the tax year the person was alive: "Any other person is
 * considered to have lived with you for all of 2025 if the person was born or
 * died in 2025 and your home was this person's home for the entire time this
 * person was alive in 2025" (irs-1040-inst-2025::sec::definitions-and-special-rules::b07).
 * A birth month or death month counts whole.
 */
export function monthsAliveIn(dependent: DependentFactValue, taxYear: number): number {
  const bornMonth = birthMonthIn(dependent.dob, taxYear) ?? 1;
  const diedMonth = birthMonthIn(dependent.dateOfDeath, taxYear) ?? MONTHS_IN_YEAR;
  return diedMonth - bornMonth + 1;
}

/* Lived with the taxpayer all year (or all the time alive); undefined while the months are missing. */
export function livedWithTaxpayerAllYear(
  dependent: DependentFactValue,
  taxYear: number,
): boolean | undefined {
  if (dependent.monthsLivedWithYou === undefined) return undefined;
  return dependent.monthsLivedWithYou >= monthsAliveIn(dependent, taxYear);
}

/*
 * The relationship test: a relative the instructions list, or "Any other
 * person (other than your spouse) who lived with you all year as a member of
 * your household" (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01).
 * Undefined while the months are missing.
 */
export function passesRelativeRelationshipTest(
  dependent: DependentFactValue,
  taxYear: number,
): boolean | undefined {
  if (SPOUSE_RELATIONSHIPS.has(normalizeRelationship(dependent.relationship))) return false;
  if (isQualifyingRelativeRelationship(dependent.relationship)) return true;
  return livedWithTaxpayerAllYear(dependent, taxYear);
}

/*
 * The gross income test: under $5,200. "the gross income of an individual who
 * is permanently and totally disabled at any time during the year doesn't
 * include income for services the individual performs at a sheltered
 * workshop" (irs-pub-501-2025::sec::gross-income-test::b02; section 152(d)(4)),
 * so that income (shelteredWorkshopIncome) is asked only for a disabled person
 * at or over the limit. Undefined while an answer is missing.
 */
export function passesGrossIncomeTest(dependent: DependentFactValue): boolean | undefined {
  if (dependent.grossIncome === undefined) return undefined;
  if (dependent.grossIncome < QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT) return true;
  if (dependent.permanentlyDisabled !== true) return false;
  if (dependent.shelteredWorkshopIncome === undefined) return undefined;
  return (
    dependent.grossIncome - dependent.shelteredWorkshopIncome <
    QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT
  );
}

/*
 * The dependency tests a relative claimed under a multiple support agreement
 * answers beyond the shared ones (Form 2120 condition 4: "The other
 * dependency tests are met", irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01):
 * a joint return (section 152(b)(2)), the citizen test with Canada and Mexico
 * (section 152(b)(3)), and a household relationship that violates local law
 * (section 152(f)(3)). True when a stated answer fails one.
 */
export function failsAgreementDependencyTests(dependent: DependentFactValue): boolean {
  const notCitizen =
    dependent.usCitizenOrResident === false &&
    dependent.adoptedByCitizen !== true &&
    dependent.residentOfCanadaOrMexico === false;
  const unlawful =
    !isQualifyingRelativeRelationship(dependent.relationship) &&
    dependent.relationshipViolatesLocalLaw === true;
  return dependent.filedJointReturn === true || notCitizen || unlawful;
}
