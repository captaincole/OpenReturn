/*
 * A made-up single filer in Florida (README.md) with every section of Form
 * 4684: three personal casualties with a net gain (Section A, Schedule D lines
 * 4 and 11), a business and investment fire (Section B), a Ponzi-type scheme
 * under Rev. Proc. 2009-20 (Section C), and a 2026 tornado she elects to deduct
 * on this return (Section D). Form 4797 takes lines 39 and 31 and figures line
 * 18a; Schedule A line 16 takes lines 32 and 18a. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { anaiyaDecisions } from "./decisions.js";
import { anaiyaExpected } from "./expected.js";
import { ANAIYA_TAX_YEAR, ANAIYA_USER_ID, anaiyaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-4684",
  "form-4797",
  "schedule-d",
  "schedule-1",
  "schedule-a",
  "form-172",
  "form-1040",
];

export const anaiyaScenario: Scenario = {
  name: "anaiya",
  description:
    "Single FL filer with every section of Form 4684: a Section A net gain split to Schedule D lines 4 and 11, a business and investment fire and a Ponzi-type theft in Section B (line 39 to Form 4797 line 3, line 31 to line 14, line 18a and line 32 to Schedule A line 16), Section C, and a Section D election for a 2026 tornado.",
  verification: "unverified",
  taxYear: ANAIYA_TAX_YEAR,
  userId: ANAIYA_USER_ID,
  facts: anaiyaFacts,
  decisions: anaiyaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: anaiyaExpected(formId),
    goldenPdfPath: lockedGoldenPath("anaiya", formId),
  })),
};
