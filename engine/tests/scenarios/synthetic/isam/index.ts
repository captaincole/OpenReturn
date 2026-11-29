/*
 * A made-up single filer in Texas (README.md): a documentary filmmaker
 * depreciates a 2022 film under the income forecast method, and 2025 is its
 * recomputation year. Form 8866 redoes 2022 to 2024 with actual income: two
 * years owe interest and one gets interest back; the net goes to Schedule 2
 * line 17n. Three prior years need two Forms 8866. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { isamDecisions } from "./decisions.js";
import { isamExpected } from "./expected.js";
import { ISAM_TAX_YEAR, ISAM_USER_ID, isamFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "form-8995",
  "schedule-1",
  "form-8866",
  "schedule-2",
  "form-1040",
];

export const isamScenario: Scenario = {
  name: "isam",
  description:
    "Single TX documentary filmmaker: a 2022 film under the income forecast method, 2025 its recomputation year; Form 8866 owes interest for 2022 and 2024, refunds it for 2023, the net on Schedule 2 line 17n.",
  verification: "unverified",
  taxYear: ISAM_TAX_YEAR,
  userId: ISAM_USER_ID,
  facts: isamFacts,
  decisions: isamDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: isamExpected(formId),
    goldenPdfPath: lockedGoldenPath("isam", formId),
  })),
};
