/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * grows citrus and trucks unsold fruit to a food bank. FTB 3547 figures her
 * credit by the mileage method; Schedule P (540) Section A2 line 6 uses all
 * of it. Schedule CA (540) line 6 column C takes the Schedule F deduction for
 * the same costs back, and Form 540 line 43 takes the credit. Utah taxed the
 * profit of her St. George fruit stand: Schedule S line 2 is Form 540 line 35
 * less the FTB 3547 credit, and line 44 takes the other state tax credit. No answer key:
 * the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { joriDecisions } from "./decisions.js";
import { joriExpected } from "./expected.js";
import { JORI_TAX_YEAR, JORI_USER_ID, joriFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-f",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "schedule-s",
  "schedule-p",
  "form-3547",
  "form-540",
];

export const joriScenario: Scenario = {
  name: "jori",
  description:
    "Single Visalia citrus grower with the donated agricultural products transportation credit by the mileage method: FTB 3547 used in full in Schedule P (540) Section A2, Schedule CA (540) line 6 column C, Form 540 line 43, and Schedule S line 2 net of the credit (Utah tax on a fruit stand).",
  taxYear: JORI_TAX_YEAR,
  userId: JORI_USER_ID,
  verification: "unverified",
  facts: joriFacts,
  decisions: joriDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: joriExpected(formId),
    goldenPdfPath: lockedGoldenPath("jori", formId),
  })),
};
