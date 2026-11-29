/*
 * Made-up taxpayer (README.md): a single Sacramento engineer whose
 * partnership passes a California Competes Tax Credit through (FTB 3531 line
 * 4a only), next to Colorado tax and a PTE elective tax credit: Schedule P
 * (540) Section B2 line 16, Schedule S line 2 and Form 540 line 45. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { elyndriaDecisions } from "./decisions.js";
import { elyndriaExpected } from "./expected.js";
import { ELYNDRIA_TAX_YEAR, ELYNDRIA_USER_ID, elyndriaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3531",
  "schedule-s",
  "form-3804-cr",
  "form-540",
];

export const elyndriaScenario: Scenario = {
  name: "elyndria",
  description:
    "Single Sacramento engineer with a California Competes Tax Credit from a partnership's K-1 (FTB 3531 line 4a, the entity as credit owner), Colorado tax and a PTE elective tax credit: Schedule P (540) Section B2 line 16, Schedule S line 2, Form 540 line 45.",
  taxYear: ELYNDRIA_TAX_YEAR,
  userId: ELYNDRIA_USER_ID,
  verification: "unverified",
  facts: elyndriaFacts,
  decisions: elyndriaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: elyndriaExpected(formId),
    goldenPdfPath: lockedGoldenPath("elyndria", formId),
  })),
};
