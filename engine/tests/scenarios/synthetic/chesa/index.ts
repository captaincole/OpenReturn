/*
 * A made-up head of household in Florida (README.md): one W-2 and a son born
 * in 2025. A paid preparer files Form 4547 with the return: Chesa opens a
 * Trump account for her son and elects the $1,000 pilot program contribution,
 * and the preparer fills the paid preparer section. Federal only. UNVERIFIED:
 * no answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { chesaDecisions } from "./decisions.js";
import { chesaExpected } from "./expected.js";
import { CHESA_TAX_YEAR, CHESA_USER_ID, chesaFacts } from "./facts.js";

const FORM_IDS = ["form-4547", "schedule-8812", "form-1040"];

export const chesaScenario: Scenario = {
  name: "chesa",
  description:
    "HOH FL filer: one W-2 and a son born in 2025 (Form 4547: a Trump account and the pilot program contribution, with the paid preparer section filled).",
  verification: "unverified",
  taxYear: CHESA_TAX_YEAR,
  userId: CHESA_USER_ID,
  facts: chesaFacts,
  decisions: chesaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: chesaExpected(formId),
    goldenPdfPath: lockedGoldenPath("chesa", formId),
  })),
};
