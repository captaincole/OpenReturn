/*
 * A made-up single filer in Washington (README.md): one W-2, and the stated
 * totals of a partnership he manages, so that its Schedule D (Form 1065) prints
 * with every line filled. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { davramDecisions } from "./decisions.js";
import { davramExpected } from "./expected.js";
import { DAVRAM_TAX_YEAR, DAVRAM_USER_ID, davramFacts } from "./facts.js";

const FORM_IDS = ["form-1065-schedule-d", "form-1040"];

export const davramScenario: Scenario = {
  name: "davram",
  description:
    "Single WA filer with one W-2 whose return also carries a partnership's stated totals: Schedule D (Form 1065) with every line filled, nothing on his own forms.",
  verification: "unverified",
  taxYear: DAVRAM_TAX_YEAR,
  userId: DAVRAM_USER_ID,
  facts: davramFacts,
  decisions: davramDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: davramExpected(formId),
    goldenPdfPath: lockedGoldenPath("davram", formId),
  })),
};
