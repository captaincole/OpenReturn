/*
 * A made-up single taxpayer in Texas (README.md) whose employer paid her in
 * restricted stock units. The shares vested and she sold them in 2025. The
 * Form 1099-B prints a basis of $0, and code B with a column (g) correction
 * keeps the income from being taxed twice. Federal only. UNVERIFIED: no answer
 * key; the values were worked out by hand from the instructions.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { meriseDecisions } from "./decisions.js";
import { meriseExpected } from "./expected.js";
import { MERISE_TAX_YEAR, MERISE_USER_ID, meriseFacts } from "./facts.js";

const FORM_IDS = ["form-8949", "schedule-d", "form-8959", "form-8960", "schedule-2", "form-1040"];

export const meriseScenario: Scenario = {
  name: "merise",
  description:
    "Single TX filer: RSUs that vest and are sold in 2025, already in the W-2, on a Form 1099-B with a basis of $0; Form 8949 code B with the correction in column (g).",
  verification: "unverified",
  taxYear: MERISE_TAX_YEAR,
  userId: MERISE_USER_ID,
  facts: meriseFacts,
  decisions: meriseDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: meriseExpected(formId),
    goldenPdfPath: lockedGoldenPath("merise", formId),
  })),
};
