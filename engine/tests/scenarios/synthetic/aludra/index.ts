/*
 * A made-up single refiner in Texas (README.md): a small refinery on Schedule
 * C whose facility still has part of its low sulfur diesel limit left, and a
 * Schedule K-1 (Form 1065) with the same credit in box 15 code AI. Form 8896
 * lines 1 to 8, Schedule C line 22 lowered by line 6, Form 3800 line 1m and
 * Schedule 3 line 6a. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine
 * changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { aludraDecisions } from "./decisions.js";
import { aludraExpected } from "./expected.js";
import { ALUDRA_TAX_YEAR, ALUDRA_USER_ID, aludraFacts } from "./facts.js";

const FORM_IDS = [
  "form-8896",
  "form-3800",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "form-8995-a",
  "form-8959",
  "form-6251",
  "schedule-1",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const aludraScenario: Scenario = {
  name: "aludra",
  description:
    "Single TX small refiner: one facility with $40,000 of its qualified costs limitation left (2002 runs 165,000 barrels: 20%) and a K-1 (Form 1065) code AI; Form 8896 lines 1 to 8, Schedule C line 22 lowered by line 6, Form 3800 line 1m, Schedule 3 line 6a.",
  verification: "unverified",
  taxYear: ALUDRA_TAX_YEAR,
  userId: ALUDRA_USER_ID,
  facts: aludraFacts,
  decisions: aludraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: aludraExpected(formId),
    goldenPdfPath: lockedGoldenPath("aludra", formId),
  })),
};
