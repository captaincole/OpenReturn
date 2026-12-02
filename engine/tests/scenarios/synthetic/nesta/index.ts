/*
 * A made-up single filer in Texas (README.md): a minister with an approved
 * Form 4361 and no other self-employment income, who left an executive job
 * after a change in control. Her return has Schedule 2 lines 4 (box 1), 13, 14,
 * 15, 17a, 17g to 17k, 17m and 17z. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { nestaDecisions } from "./decisions.js";
import { nestaExpected } from "./expected.js";
import { NESTA_TAX_YEAR, NESTA_USER_ID, nestaFacts } from "./facts.js";

const FORM_IDS = [
  "schedule-1",
  "schedule-1-a",
  "schedule-2",
  "schedule-3",
  "form-8959",
  "form-1040",
];

export const nestaScenario: Scenario = {
  name: "nesta",
  description:
    "Single TX minister (Form 4361, no Schedule SE) and former executive: Schedule 2 line 4 box 1, lines 13, 14, 15, 17a, 17g–17k, 17m and 17z, the total on Form 1040 line 23.",
  verification: "unverified",
  taxYear: NESTA_TAX_YEAR,
  userId: NESTA_USER_ID,
  facts: nestaFacts,
  decisions: nestaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: nestaExpected(formId),
    goldenPdfPath: lockedGoldenPath("nesta", formId),
  })),
};
