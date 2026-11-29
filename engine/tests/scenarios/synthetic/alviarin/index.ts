/*
 * Made-up taxpayer (README.md): a single full-year California resident with
 * W-2 wages and five repealed California credit carryovers. FTB 3540 Part I
 * lists them; Schedule P (540) Section A2 lines 6 to 8 and Section B2 lines 16
 * and 17 use them, and Form 540 line 45 takes the total. FTB 3540 Part II
 * recaptures a farmworker housing credit and an environmental tax credit on
 * Form 540 line 63. No answer key: the expected values are hand-checked,
 * locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { alviarinDecisions } from "./decisions.js";
import { alviarinExpected } from "./expected.js";
import { ALVIARIN_TAX_YEAR, ALVIARIN_USER_ID, alviarinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3540",
  "form-540",
];

export const alviarinScenario: Scenario = {
  name: "alviarin",
  description:
    "Single Bakersfield engineer with five repealed California credit carryovers and two credit recaptures: FTB 3540 Parts I and II, Schedule P (540) Section A2 lines 6 to 8 and Section B2 lines 16 and 17, Form 540 lines 45 and 63.",
  taxYear: ALVIARIN_TAX_YEAR,
  userId: ALVIARIN_USER_ID,
  verification: "unverified",
  facts: alviarinFacts,
  decisions: alviarinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: alviarinExpected(formId),
    goldenPdfPath: lockedGoldenPath("alviarin", formId),
  })),
};
