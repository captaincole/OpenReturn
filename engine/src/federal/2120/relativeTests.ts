/*
 * Condition 4 of Form 2120: "The other dependency tests are met. See Step 4,
 * Is Your Qualifying Relative Your Dependent"
 * (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01). The engine
 * checks the tests its dependent fact can answer, with the rules every form
 * shares (facts/kinds/dependentStatus.ts and qualifyingRelative.ts): the
 * person is not the taxpayer's qualifying child, is a relative or lived with
 * the taxpayer all year, and had gross income under the limit. The joint
 * return test and the citizen test stay Cade's questions (QUESTIONS.md).
 */

import {
  isTaxpayersQualifyingChild,
  passesGrossIncomeTest,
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
 * Condition 4, in the order the 1040 instructions list the tests. The first
 * failing test decides; with none failing, a missing answer waits.
 */
export function otherDependencyTests(
  dependent: DependentFactValue,
  name: string,
  claimant: Claimant,
): RelativeTestsResult {
  const results = [
    qualifyingChildTest(dependent, name, claimant),
    outcome(
      passesRelativeRelationshipTest(dependent, TAX_YEAR),
      `${name} is not a relative the 1040 instructions list and did not live with the taxpayer all year`,
    ),
    outcome(passesGrossIncomeTest(dependent), `${name} had gross income of $5,200 or more`),
  ];
  const failed = results.find((each) => each.result === "fails");
  if (failed !== undefined) return failed;
  return results.some((each) => each.result === "waits") ? WAITS : PASS;
}
