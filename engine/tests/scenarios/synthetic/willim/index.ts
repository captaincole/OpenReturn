/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * grows vegetables and employs two eligible individuals with a reservation
 * for the Homeless Hiring Tax Credit. Their wages are on Schedule F, so
 * Schedule CA (540) line 6 column C takes FTB 3831 line 1 off them (vanin
 * covers Schedule C). Schedule P (540) Section A2 line 6 takes the credit,
 * and Form 540 line 43 shows it. No answer key: the expected values are
 * hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { willimDecisions } from "./decisions.js";
import { willimExpected } from "./expected.js";
import { WILLIM_TAX_YEAR, WILLIM_USER_ID, willimFacts } from "./facts.js";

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
  "form-3831",
  "form-540",
];

export const willimScenario: Scenario = {
  name: "willim",
  description:
    "Single Salinas vegetable grower with the Homeless Hiring Tax Credit for two farm hands: FTB 3831 Worksheet 1, Schedule CA (540) line 6 column C on the Schedule F wages, Schedule P (540) Section A2 line 6 and Form 540 line 43.",
  taxYear: WILLIM_TAX_YEAR,
  userId: WILLIM_USER_ID,
  verification: "unverified",
  facts: willimFacts,
  decisions: willimDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: willimExpected(formId),
    goldenPdfPath: lockedGoldenPath("willim", formId),
  })),
};
