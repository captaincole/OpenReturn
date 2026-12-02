/*
 * A made-up taxpayer (README.md): a single part-year resident, 66, who moved
 * from Fresno to Medford, Oregon on August 31, 2025, with wages from both
 * jobs and a prize from a California contest. Form 540NR with the household
 * credits (lines 51 to 55), the renter's credit for 8 months, Form 592-B
 * withholding, the code 400 limit and the other contributions, line 102, the
 * refund split and Side 6. UNVERIFIED: no answer key; the expected values are
 * engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { malindDecisions } from "./decisions.js";
import { malindExpected } from "./expected.js";
import { MALIND_TAX_YEAR, MALIND_USER_ID, malindFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-1", "schedule-1-a", "form-1040", "schedule-ca-540nr", "form-540nr"];

export const malindScenario: Scenario = {
  name: "malind",
  description:
    "Single part-year resident, 66, who moved out of California on August 31: the household credits and their percentage (Form 540NR lines 51 to 55), the renter's credit for 8 months (line 61), Form 592-B withholding (line 83), line 102, the contributions with the code 400 limit, the refund split (lines 126 and 127) and the header and signing answers.",
  taxYear: MALIND_TAX_YEAR,
  userId: MALIND_USER_ID,
  verification: "unverified",
  facts: malindFacts,
  decisions: malindDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: malindExpected(formId),
    goldenPdfPath: lockedGoldenPath("malind", formId),
  })),
};
