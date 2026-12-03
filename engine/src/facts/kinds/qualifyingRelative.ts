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
import {
  isQualifyingChildRelationship,
  normalizeRelationship,
  type DependentFactValue,
} from "./dependents.js";

/* "Who had gross income of less than $5,200 in 2025" (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01). */
export const QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT = 5200;

const MONTHS_IN_YEAR = 12;

/*
 * The relatives who need not live with the taxpayer, as the 1040 prints
 * them, beyond the qualifying-child relationships (a child, stepchild, foster
 * child, sibling, half or step sibling, a descendant of a child or sibling):
 * "Father, mother, or an ancestor or sibling of either of them (for example,
 * your grandmother, grandfather, aunt, or uncle)" and "Stepbrother,
 * stepsister, stepfather, stepmother, son-in-law, daughter-in-law,
 * father-in-law, mother-in-law, brother-in-law, or sister-in-law"
 * (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01). A cousin is
 * not one: "Your cousin must live with you all year" (Pub 501).
 */
export const OTHER_RELATIVE_RELATIONSHIPS: ReadonlySet<string> = new Set([
  "father",
  "mother",
  "parent",
  "grandfather",
  "grandmother",
  "grandparent",
  "great grandfather",
  "great grandmother",
  "great grandparent",
  "aunt",
  "uncle",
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

export const isQualifyingRelativeRelationship = (relationship: string): boolean =>
  isQualifyingChildRelationship(relationship) ||
  OTHER_RELATIVE_RELATIONSHIPS.has(normalizeRelationship(relationship));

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
