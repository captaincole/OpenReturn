/*
 * Made-up taxpayer (README.md): a single Fresno resident who owns two
 * low-income housing buildings with a decreased basis and holds the credit
 * through an S corporation, a trust and a partnership, next to College Access
 * and natural heritage K-1 credits: FTB 3521 Parts I to III, FTB 3801-CR,
 * Schedule P (540) Section B2 lines 16 to 18, Form 540 line 45. No answer
 * key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { gitaraDecisions } from "./decisions.js";
import { gitaraExpected } from "./expected.js";
import { GITARA_TAX_YEAR, GITARA_USER_ID, gitaraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "form-1040",
  "schedule-ca",
  "form-3521",
  "form-3801-cr",
  "form-3592",
  "form-3503",
  "schedule-p",
  "form-540",
];

export const gitaraScenario: Scenario = {
  name: "gitara",
  description:
    "Single Fresno filer with California low-income housing credits from two buildings she owns (Part III recomputations) and three K-1s, and College Access and natural heritage K-1 credits: FTB 3521, FTB 3801-CR, Schedule P (540) Section B2, Form 540 line 45.",
  taxYear: GITARA_TAX_YEAR,
  userId: GITARA_USER_ID,
  verification: "unverified",
  facts: gitaraFacts,
  decisions: gitaraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: gitaraExpected(formId),
    goldenPdfPath: lockedGoldenPath("gitara", formId),
  })),
};
