/*
 * Condition 4 of Form 2120: "The other dependency tests are met. See Step 4,
 * Is Your Qualifying Relative Your Dependent"
 * (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01). The engine
 * checks the tests its dependent fact can answer: the person is not the
 * taxpayer's qualifying child, is a relative or lived with the taxpayer all
 * year, and had gross income under the limit. The joint return test and the
 * citizen test, and whether the person is another taxpayer's qualifying
 * child, stay Cade's questions (QUESTIONS.md).
 */

import { birthMonthIn } from "../../birthDate.js";
import {
  isQualifyingChildRelationship,
  livedWithTaxpayerOverHalfYear,
  normalizeRelationship,
  passesQualifyingChildAgeTest,
  type DependentFactValue,
} from "../../facts/index.js";
import { TAX_YEAR } from "./lines.js";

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
export function monthsAliveIn(dependent: DependentFactValue, taxYear = TAX_YEAR): number {
  const bornMonth = birthMonthIn(dependent.dob, taxYear) ?? 1;
  const diedMonth = birthMonthIn(dependent.dateOfDeath, taxYear) ?? MONTHS_IN_YEAR;
  return diedMonth - bornMonth + 1;
}

/* Lived with the taxpayer all year (or all the time alive); undefined while the months are missing. */
export function livedWithTaxpayerAllYear(
  dependent: DependentFactValue,
  taxYear = TAX_YEAR,
): boolean | undefined {
  if (dependent.monthsLivedWithYou === undefined) return undefined;
  return dependent.monthsLivedWithYou >= monthsAliveIn(dependent, taxYear);
}

/* What the tests found: pass, a sentence on why the claim fails, or an answer still missing. */
export type RelativeTestsResult =
  { result: "pass" } | { result: "fails"; reason: string } | { result: "waits" };

const PASS: RelativeTestsResult = { result: "pass" };
const WAITS: RelativeTestsResult = { result: "waits" };

/*
 * "The rules for multiple support agreements apply to claiming an exemption
 * for a qualifying relative and don't apply to claiming an exemption for a
 * qualifying child" (irs-2120-form-2025::sec::omb-no-1545-0074::b02). A
 * child by relationship who passes the age test and lived with the taxpayer
 * over half the year is the taxpayer's qualifying child.
 */
function qualifyingChildTest(dependent: DependentFactValue, name: string): RelativeTestsResult {
  if (!isQualifyingChildRelationship(dependent.relationship)) return PASS;
  const age = passesQualifyingChildAgeTest(dependent, TAX_YEAR);
  const lived = livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR);
  if (age === false || lived === false) return PASS;
  if (age === undefined || lived === undefined) return WAITS;
  return {
    result: "fails",
    reason: `${name} is the taxpayer's qualifying child, and the multiple support rules apply only to a qualifying relative`,
  };
}

/* "Lived with you all year as a member of your household", for a person who is not a relative. */
function relationshipTest(dependent: DependentFactValue, name: string): RelativeTestsResult {
  if (isQualifyingRelativeRelationship(dependent.relationship)) return PASS;
  const allYear = livedWithTaxpayerAllYear(dependent);
  if (allYear === undefined) return WAITS;
  return allYear
    ? PASS
    : {
        result: "fails",
        reason: `${name} is not a relative the 1040 instructions list and did not live with the taxpayer all year`,
      };
}

/*
 * The gross income test. The exception for a permanently and totally
 * disabled person's income from a sheltered workshop is not modeled
 * (QUESTIONS.md), so a disabled person over the limit is "unsettled".
 */
function grossIncomeTest(
  dependent: DependentFactValue,
  name: string,
): RelativeTestsResult | { result: "unsettled"; reason: string } {
  if (dependent.grossIncome === undefined) return WAITS;
  if (dependent.grossIncome < QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT) return PASS;
  if (dependent.permanentlyDisabled === true) {
    return {
      result: "unsettled",
      reason: `${name} had gross income of $5,200 or more and is permanently and totally disabled; the engine does not apply the exception for income from a sheltered workshop`,
    };
  }
  return { result: "fails", reason: `${name} had gross income of $5,200 or more` };
}

/*
 * Condition 4, in the order the 1040 instructions list the tests. The first
 * failing test decides; with none failing, a missing answer waits.
 */
export function otherDependencyTests(
  dependent: DependentFactValue,
  name: string,
): RelativeTestsResult | { result: "unsettled"; reason: string } {
  const results = [
    qualifyingChildTest(dependent, name),
    relationshipTest(dependent, name),
    grossIncomeTest(dependent, name),
  ];
  const decided = results.find((each) => each.result === "fails" || each.result === "unsettled");
  if (decided !== undefined) return decided;
  return results.some((each) => each.result === "waits") ? WAITS : PASS;
}
