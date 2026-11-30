/*
 * A made-up single filer in Nevada (README.md): one W-2, and his answers about
 * a foreign partnership to which he contributed property under the gain
 * deferral method, so that his Schedule H (Form 8865) prints every row of
 * Parts I to VI. Federal only. UNVERIFIED: no answer key; the expected values
 * are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { bruanDecisions } from "./decisions.js";
import { bruanExpected } from "./expected.js";
import { BRUAN_TAX_YEAR, BRUAN_USER_ID, bruanFacts } from "./facts.js";

const FORM_IDS = [
  "form-8865-schedule-h",
  "form-8865-schedule-g",
  "form-8865-schedule-o",
  "form-8865",
  "schedule-e",
  "schedule-1",
  "form-1040",
  "schedule-2",
  "form-8959",
];

export const bruanScenario: Scenario = {
  name: "bruan",
  description:
    "Single NV filer with one W-2 who applies the gain deferral method to property he put in a German partnership: Schedule H (Form 8865) with every part filled.",
  verification: "unverified",
  taxYear: BRUAN_TAX_YEAR,
  userId: BRUAN_USER_ID,
  facts: bruanFacts,
  decisions: bruanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: bruanExpected(formId),
    goldenPdfPath: lockedGoldenPath("bruan", formId),
  })),
};
