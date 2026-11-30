/*
 * A made-up single filer in Nevada (README.md): one W-2, and his answers about
 * a foreign partnership he controls, so that his Form 8865 prints with nearly
 * every line filled. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { bryneDecisions } from "./decisions.js";
import { bryneExpected } from "./expected.js";
import { BRYNE_TAX_YEAR, BRYNE_USER_ID, bryneFacts } from "./facts.js";

const FORM_IDS = [
  "form-8865",
  "form-8865-schedule-g",
  "form-8865-schedule-p",
  "form-8865-schedule-o",
  "schedule-e",
  "schedule-1",
  "form-1040",
];

export const bryneScenario: Scenario = {
  name: "bryne",
  description:
    "Single NV filer with one W-2 who controls an Italian partnership in euros: Form 8865 for a Category 1, 3 and 4 filer, and his own Schedule K-1 with no amounts.",
  verification: "unverified",
  taxYear: BRYNE_TAX_YEAR,
  userId: BRYNE_USER_ID,
  facts: bryneFacts,
  decisions: bryneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: bryneExpected(formId),
    goldenPdfPath: lockedGoldenPath("bryne", formId),
  })),
};
