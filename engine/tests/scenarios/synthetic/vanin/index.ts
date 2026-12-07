/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * runs a bakery and employs eligible individuals with a reservation for the
 * Homeless Hiring Tax Credit. FTB 3831 Worksheet 1 lists six of them, and the
 * $30,000 limit cuts line 1; line 2 adds a partnership's K-1 credit and line
 * 3 a 2024 carryover. Schedule P (540) Section A2 line 6 uses part of it, and
 * line 6 carries the rest. Schedule CA (540) line 3 column C takes line 1 off
 * the Schedule C wages (line 2 reduces the partnership's own wage deduction at
 * the entity level). Form 540 line 43 takes the credit. No answer key: the
 * expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { vaninDecisions } from "./decisions.js";
import { vaninExpected } from "./expected.js";
import { VANIN_TAX_YEAR, VANIN_USER_ID, vaninFacts } from "./facts.js";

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
  "form-3831",
  "form-540",
];

export const vaninScenario: Scenario = {
  name: "vanin",
  description:
    "Single Oakland bakery owner with the Homeless Hiring Tax Credit (six eligible individuals with a reservation, the $30,000 limit, a K-1 credit, a 2024 carryover): FTB 3831 line 5a from Schedule P (540) Section A2 line 6, a carryover on line 6, Schedule CA (540) line 3 column C, Form 540 line 43.",
  taxYear: VANIN_TAX_YEAR,
  userId: VANIN_USER_ID,
  verification: "unverified",
  facts: vaninFacts,
  decisions: vaninDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: vaninExpected(formId),
    goldenPdfPath: lockedGoldenPath("vanin", formId),
  })),
};
