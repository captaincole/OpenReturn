/*
 * A made-up single filer in Nevada (README.md): one W-2, and his answers about
 * a foreign partnership whose interest changed seven times in 2025, so that
 * his Schedule P (Form 8865) prints every part. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { amicoDecisions } from "./decisions.js";
import { amicoExpected } from "./expected.js";
import { AMICO_TAX_YEAR, AMICO_USER_ID, amicoFacts } from "./facts.js";

const FORM_IDS = ["form-8865-schedule-p", "form-8865", "form-1040"];

export const amicoScenario: Scenario = {
  name: "amico",
  description:
    "Single NV filer with one W-2 whose interest in a Portuguese partnership changed seven times: Schedule P (Form 8865) for a Category 4 filer, nothing on his own forms.",
  verification: "unverified",
  taxYear: AMICO_TAX_YEAR,
  userId: AMICO_USER_ID,
  facts: amicoFacts,
  decisions: amicoDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: amicoExpected(formId),
    goldenPdfPath: lockedGoldenPath("amico", formId),
  })),
};
