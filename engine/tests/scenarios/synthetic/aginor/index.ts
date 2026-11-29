/*
 * A made-up single filer in Washington (README.md): a W-2, and 40% of a
 * Norwegian company. Form 5471 as a Category 5a filer, with separate
 * Schedule J for its passive and general category E&P and the TOTAL one.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { aginorDecisions } from "./decisions.js";
import { aginorExpected } from "./expected.js";
import { AGINOR_TAX_YEAR, AGINOR_USER_ID, aginorFacts } from "./facts.js";

const FORM_IDS = ["form-5471-schedule-j", "form-5471", "schedule-1", "form-1040"];

export const aginorScenario: Scenario = {
  name: "aginor",
  description:
    "Single WA filer: a W-2 and 40% of a Norwegian CFC (Category 5a): Form 5471 and separate Schedule J for the passive and general categories and the TOTAL one.",
  verification: "unverified",
  taxYear: AGINOR_TAX_YEAR,
  userId: AGINOR_USER_ID,
  facts: aginorFacts,
  decisions: aginorDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: aginorExpected(formId),
    goldenPdfPath: lockedGoldenPath("aginor", formId),
  })),
};
