/*
 * A made-up single filer in Washington (README.md): a W-2, and the English
 * company she owns in full. Form 5471 with its separate Schedule P in two
 * categories (general and passive) and a TOTAL copy, the subpart F
 * inclusions on Schedule 1 line 8n, and the section 986(c) gain on her 2025
 * distributions of previously taxed earnings on line 8z. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { breaneDecisions } from "./decisions.js";
import { breaneExpected } from "./expected.js";
import { BREANE_TAX_YEAR, BREANE_USER_ID, breaneFacts } from "./facts.js";

const FORM_IDS = [
  "form-5471-schedule-p",
  "form-5471",
  "form-5471-schedule-i-1",
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
];

export const breaneScenario: Scenario = {
  name: "breane",
  description:
    "Single WA filer: a W-2 and a wholly owned English CFC (Form 5471 with separate Schedule P in the general and passive categories plus TOTAL, subpart F on Schedule 1 line 8n, the section 986(c) gain on line 8z).",
  verification: "unverified",
  taxYear: BREANE_TAX_YEAR,
  userId: BREANE_USER_ID,
  facts: breaneFacts,
  decisions: breaneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: breaneExpected(formId),
    goldenPdfPath: lockedGoldenPath("breane", formId),
  })),
};
