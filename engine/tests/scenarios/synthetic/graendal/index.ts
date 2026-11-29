/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * grows stone fruit, vegetables and almonds and gives surplus produce to a
 * food bank. FTB 3814 Part I lists five donations valued three ways; Part II
 * adds a K-1 credit and a 2024 carryover. Schedule P (540) Section A2 line 6
 * limits the credit to the tax over TMT, and line 7 carries the rest.
 * Schedule CA (540) line 6 column C takes the credit off the Schedule F costs
 * and line 5 column C the K-1 credit; Form 540 line 43 takes the credit. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { graendalDecisions } from "./decisions.js";
import { graendalExpected } from "./expected.js";
import { GRAENDAL_TAX_YEAR, GRAENDAL_USER_ID, graendalFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-f",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3814",
  "form-540",
];

export const graendalScenario: Scenario = {
  name: "graendal",
  description:
    "Single Sanger grower with the new donated fresh fruits or vegetables credit: FTB 3814 with five donations, a K-1 credit and a carryover, limited by the tax over TMT in Schedule P (540) Section A2, Schedule CA (540) lines 5 and 6 column C, and Form 540 line 43.",
  taxYear: GRAENDAL_TAX_YEAR,
  userId: GRAENDAL_USER_ID,
  verification: "unverified",
  facts: graendalFacts,
  decisions: graendalDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: graendalExpected(formId),
    goldenPdfPath: lockedGoldenPath("graendal", formId),
  })),
};
