/*
 * Step 4, question 2 of Form 1040 line 27a: the age test for a filer without a
 * qualifying child (irs-1040-inst-2025::sec::no-continue-5::b02; Pub. 596 Rule 11).
 */

import { reachedAgeByDate } from "../../birthDate.js";
import type { DateOfDeath } from "../../facts/index.js";
import { isYoungerThan } from "./qualifyingChild.js";

// Step 4, question 2: "born after December 31, 1960, and before January 2, 2001".
const NO_CHILD_BORN_AFTER = "12/31/1960";
const NO_CHILD_BORN_BEFORE = "01/02/2001";
// Pub. 596 Rule 11: "at least age 25 but under age 65".
const NO_CHILD_YOUNGEST = 25;
const NO_CHILD_OLDEST = 65;

/*
 * Step 4, question 2: at least age 25 but under 65 at the end of 2025. A person
 * who died in 2025 is tested at the date of death: "A taxpayer who died in
 * 2025 meets the age test if the taxpayer was at least age 25 but under age
 * 65 at the time of death", and a joint return meets it when the spouse who
 * died did (irs-pub-596-2025::sec::rule-11-you-must-meet-the::b01, ::b02;
 * irs-1040-inst-2025::sec::no-continue-5::b02 sends such a return there).
 * Undefined without a date of birth.
 */
export function noChildEicAge(dob: string | undefined, death?: DateOfDeath): boolean | undefined {
  if (death !== undefined) {
    const youngest = reachedAgeByDate(dob, NO_CHILD_YOUNGEST, death);
    const oldest = reachedAgeByDate(dob, NO_CHILD_OLDEST, death);
    return youngest === undefined || oldest === undefined ? undefined : youngest && !oldest;
  }
  const after = isYoungerThan(dob, NO_CHILD_BORN_AFTER);
  const before = isYoungerThan(NO_CHILD_BORN_BEFORE, dob);
  return after === undefined || before === undefined ? undefined : after && before;
}
