/*
 * A made-up single filer in Texas (README.md): a minister with an approved
 * Form 4361 and a small piano business who elects the nonfarm optional method
 * (Schedule SE line A, lines 4b, 16 and 17; line 2 skipped, line 3 at 0).
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { caralineDecisions } from "./decisions.js";
import { caralineExpected } from "./expected.js";
import { CARALINE_TAX_YEAR, CARALINE_USER_ID, caralineFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "form-8995",
  "schedule-1",
  "schedule-2",
  "form-1040",
];

export const caralineScenario: Scenario = {
  name: "caraline",
  description:
    "Single TX minister with an approved Form 4361 and a piano business on the nonfarm optional method: Schedule SE line A, lines 4b, 16 and 17 (line 2 skipped), Schedule 2 line 4 and Schedule 1 line 15.",
  verification: "unverified",
  taxYear: CARALINE_TAX_YEAR,
  userId: CARALINE_USER_ID,
  facts: caralineFacts,
  decisions: caralineDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: caralineExpected(formId),
    goldenPdfPath: lockedGoldenPath("caraline", formId),
  })),
};
