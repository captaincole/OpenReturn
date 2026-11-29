/*
 * A made-up single filer in Texas (README.md): a truck and trailer leasing
 * business that is not a small business taxpayer, so section 163(j) limits its
 * interest. Form 8990 disallows part of this year's interest and all of last
 * year's carryforward, and Schedule C lines 16a and 16b take the allowed
 * interest. Two partnerships and an S corporation fill Schedules A and B.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { colindaDecisions } from "./decisions.js";
import { colindaExpected } from "./expected.js";
import { COLINDA_TAX_YEAR, COLINDA_USER_ID, colindaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8990",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995-a",
  "form-8959",
  "schedule-2",
  "form-1040",
];

export const colindaScenario: Scenario = {
  name: "colinda",
  description:
    "Single TX filer: a leasing business above the $31 million gross receipts test; Form 8990 limits its interest (line 31 $1,136,135), Schedule C lines 16a and 16b take the allowed part, and K-1s fill Schedules A and B.",
  verification: "unverified",
  taxYear: COLINDA_TAX_YEAR,
  userId: COLINDA_USER_ID,
  facts: colindaFacts,
  decisions: colindaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: colindaExpected(formId),
    goldenPdfPath: lockedGoldenPath("colinda", formId),
  })),
};
