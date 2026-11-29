/*
 * A made-up single filer in Houston (README.md): a U.S. shareholder of two
 * foreign corporations, one the seller and one the buyer in a section 338(g)
 * deemed sale. Form 8883 twice: the old target's original statement (ADSP and
 * the residual method), and a new target's supplemental statement for a 2025
 * earn-out (AGUB with nonrecently purchased stock, and the increase). Federal
 * only. UNVERIFIED: no answer key; the expected values are engine output
 * checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jaharDecisions } from "./decisions.js";
import { jaharExpected } from "./expected.js";
import { JAHAR_TAX_YEAR, JAHAR_USER_ID, jaharFacts } from "./facts.js";

/* Every form the engine files for these facts. */
export const FORM_IDS = ["form-8883", "form-1040"];

export const jaharScenario: Scenario = {
  name: "jahar",
  description:
    "Single TX filer, a U.S. shareholder of foreign corporations: Form 8883 for an old target (ADSP, residual method) and a new target's supplemental statement (AGUB, earn-out increase).",
  verification: "unverified",
  taxYear: JAHAR_TAX_YEAR,
  userId: JAHAR_USER_ID,
  facts: jaharFacts,
  decisions: jaharDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jaharExpected(formId),
    goldenPdfPath: lockedGoldenPath("jahar", formId),
  })),
};
