/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * distributes fresh produce and hauls donated produce to food banks. FTB 3547
 * adds her own credit on the actual costs, a partnership's pass-through credit
 * and a 2024 carryover; Schedule P (540) Section A2 line 6 uses part of it and
 * line 8 carries the rest. Schedule CA (540) lines 3 and 5 column C take the
 * deduction for the same costs back, and Form 540 line 43 takes the credit. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { padanDecisions } from "./decisions.js";
import { padanExpected } from "./expected.js";
import { PADAN_TAX_YEAR, PADAN_USER_ID, padanFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3547",
  "form-540",
];

export const padanScenario: Scenario = {
  name: "padan",
  description:
    "Single Fresno produce distributor with the donated agricultural products transportation credit (actual costs, a K-1 credit, a 2024 carryover): FTB 3547 line 7a from Schedule P (540) Section A2 line 6, a carryover on line 8, Schedule CA (540) lines 3 and 5 column C, Form 540 line 43.",
  taxYear: PADAN_TAX_YEAR,
  userId: PADAN_USER_ID,
  verification: "unverified",
  facts: padanFacts,
  decisions: padanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: padanExpected(formId),
    goldenPdfPath: lockedGoldenPath("padan", formId),
  })),
};
