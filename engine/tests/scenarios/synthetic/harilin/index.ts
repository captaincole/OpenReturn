/*
 * A made-up single filer in South Dakota (README.md): a grain farm (Schedule F)
 * that markets part of its crop through a specified agricultural cooperative,
 * with qualified payments on Form 1099-PATR box 7. Schedule D (Form 8995-A) and
 * Form 8995-A line 14. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine
 * changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { harilinDecisions } from "./decisions.js";
import { harilinExpected } from "./expected.js";
import { HARILIN_TAX_YEAR, HARILIN_USER_ID, harilinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "schedule-f",
  "schedule-se",
  "schedule-1",
  "form-8995-a-schedule-d",
  "form-8995-a",
  "schedule-2",
  "form-1040",
];

export const harilinScenario: Scenario = {
  name: "harilin",
  description:
    "Single SD grain farmer, a patron of a specified agricultural cooperative with Form 1099-PATR qualified payments: every line of Schedule D (Form 8995-A) column A, and the patron reduction on Form 8995-A line 14.",
  verification: "unverified",
  taxYear: HARILIN_TAX_YEAR,
  userId: HARILIN_USER_ID,
  facts: harilinFacts,
  decisions: harilinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: harilinExpected(formId),
    goldenPdfPath: lockedGoldenPath("harilin", formId),
  })),
};
