/*
 * A made-up single filer in Texas (README.md): a W-2, and the Irish company she
 * owns in full. Form 5471 with all six pages (Categories 4 and 5a), its subpart
 * F and section 956 amounts on Schedule 1 line 8n, and the exchange gain on a
 * distribution of earlier-taxed earnings on Schedule 1 line 8z. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { aeldraDecisions } from "./decisions.js";
import { aeldraExpected } from "./expected.js";
import { AELDRA_TAX_YEAR, AELDRA_USER_ID, aeldraFacts } from "./facts.js";

const FORM_IDS = [
  "form-5471",
  "form-5471-schedule-e",
  "form-5471-schedule-h",
  "form-5471-schedule-i-1",
  "form-5471-schedule-j",
  "form-5471-schedule-m",
  "form-5471-schedule-p",
  "form-5471-schedule-q",
  "form-5471-schedule-r",
  "form-8992",
  "form-8992-schedule-a",
  "schedule-1",
  "form-1040",
];

export const aeldraScenario: Scenario = {
  name: "aeldra",
  description:
    "Single TX filer: a W-2 and a wholly owned Irish CFC (Form 5471 all six pages, Schedule I subpart F and section 956 amounts on Schedule 1 line 8n, a PTEP exchange gain on line 8z).",
  verification: "unverified",
  taxYear: AELDRA_TAX_YEAR,
  userId: AELDRA_USER_ID,
  facts: aeldraFacts,
  decisions: aeldraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: aeldraExpected(formId),
    goldenPdfPath: lockedGoldenPath("aeldra", formId),
  })),
};
