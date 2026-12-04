/*
 * Condition 4 of Form 2120: "The other dependency tests are met. See Step 4,
 * Is Your Qualifying Relative Your Dependent"
 * (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01). The engine
 * checks, with the rules every form shares (facts/kinds/dependentStatus.ts and
 * qualifyingRelative.ts): the person is not the taxpayer's qualifying child
 * and not another taxpayer's, is a relative or lived with the taxpayer all
 * year in a relationship that does not violate local law, had gross income
 * under the limit, is a citizen, national or resident of the United States,
 * Canada or Mexico, and filed no joint return; and the taxpayer cannot be
 * claimed as someone's dependent (section 152(b), (d), (f)(3)).
 */

import {
  isQualifyingChildRelationship,
  isQualifyingRelativeRelationship,
  isTaxpayersQualifyingChild,
  passesGrossIncomeTest,
  passesQualifyingChildAgeTest,
  passesRelativeRelationshipTest,
  type Claimant,
  type DependentFactValue,
} from "../../facts/index.js";
import { TAX_YEAR } from "./lines.js";

/* What the tests found: pass, a sentence on why the claim fails, or an answer still missing. */
export type RelativeTestsResult =
  { result: "pass" } | { result: "fails"; reason: string } | { result: "waits" };

const PASS: RelativeTestsResult = { result: "pass" };
const WAITS: RelativeTestsResult = { result: "waits" };

const outcome = (passes: boolean | undefined, reason: string): RelativeTestsResult => {
  if (passes === undefined) return WAITS;
  return passes ? PASS : { result: "fails", reason };
};

/*
 * "The rules for multiple support agreements apply to claiming an exemption
 * for a qualifying relative and don't apply to claiming an exemption for a
 * qualifying child" (irs-2120-form-2025::sec::omb-no-1545-0074::b02).
 */
function qualifyingChildTest(
  dependent: DependentFactValue,
  name: string,
  claimant: Claimant,
): RelativeTestsResult {
  const child = isTaxpayersQualifyingChild(dependent, TAX_YEAR, claimant);
  return outcome(
    child === undefined ? undefined : !child,
    `${name} is the taxpayer's qualifying child, and the multiple support rules apply only to a qualifying relative`,
  );
}

/*
 * "Who wasn't a qualifying child ... of any taxpayer for 2025"
 * (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01): a child by
 * relationship and age who is not this taxpayer's qualifying child can be
 * the qualifying child of the person the child lived with; the answer says.
 */
function otherTaxpayersChildTest(dependent: DependentFactValue, name: string): RelativeTestsResult {
  const couldBe =
    isQualifyingChildRelationship(dependent.relationship) &&
    passesQualifyingChildAgeTest(dependent, TAX_YEAR) === true;
  const theirs = couldBe ? dependent.qualifyingChildOfAnotherTaxpayer : false;
  return outcome(
    theirs === undefined ? undefined : !theirs,
    `${name} is the qualifying child of another taxpayer`,
  );
}

/* "U.S. citizen, U.S. national, U.S. resident alien, or a resident of Canada or Mexico" (::yes-continue-no-stop-4::b01). */
function citizenTest(dependent: DependentFactValue, name: string): RelativeTestsResult {
  // The adopted child exception (irs-1040-inst-2025::sec::definitions-and-special-rules::b05).
  const citizen = dependent.adoptedByCitizen === true ? true : dependent.usCitizenOrResident;
  return outcome(
    citizen === false ? dependent.residentOfCanadaOrMexico : citizen,
    `${name} is not a citizen, national or resident of the United States, Canada or Mexico`,
  );
}

/* A person who qualifies only by living in the household: the relationship must not violate local law (section 152(f)(3)). */
function localLawTest(dependent: DependentFactValue, name: string): RelativeTestsResult {
  if (isQualifyingRelativeRelationship(dependent.relationship)) return PASS;
  const violates = dependent.relationshipViolatesLocalLaw;
  return outcome(
    violates === undefined ? undefined : !violates,
    `${name}'s relationship with the taxpayer violates local law, so ${name} is not a member of the household`,
  );
}

/*
 * Condition 4, in the order the 1040 instructions list the tests. The first
 * failing test decides; with none failing, a missing answer waits.
 * `claimable`: the taxpayer (or the spouse on a joint return) can be claimed
 * as someone's dependent, the answer Form 1040 line 12a reads: "If an
 * individual is a dependent of a taxpayer ... such individual shall be
 * treated as having no dependents" (usc-26-2025::sec::s152::b-1).
 */
export function otherDependencyTests(
  dependent: DependentFactValue,
  name: string,
  claimant: Claimant,
  claimable = false,
): RelativeTestsResult {
  const relationship = passesRelativeRelationshipTest(dependent, TAX_YEAR);
  const results = [
    qualifyingChildTest(dependent, name, claimant),
    otherTaxpayersChildTest(dependent, name),
    outcome(
      relationship,
      `${name} is not a relative the 1040 instructions list and did not live with the taxpayer all year`,
    ),
    relationship === true ? localLawTest(dependent, name) : PASS,
    outcome(passesGrossIncomeTest(dependent), `${name} had gross income of $5,200 or more`),
    citizenTest(dependent, name),
    outcome(
      dependent.filedJointReturn === undefined ? undefined : !dependent.filedJointReturn,
      `${name} filed a joint return`,
    ),
    outcome(!claimable, "the taxpayer can be claimed as a dependent, and so can claim no one"),
  ];
  const failed = results.find((each) => each.result === "fails");
  if (failed !== undefined) return failed;
  return results.some((each) => each.result === "waits") ? WAITS : PASS;
}
