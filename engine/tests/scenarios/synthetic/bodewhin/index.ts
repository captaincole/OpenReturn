/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * runs a machine shop in a designated geographic area and hired three
 * qualified full-time employees. FTB 3554 figures the net increase in
 * full-time employees, a partial applicable percentage and her own credit,
 * adds a partnership's pass-through credit and a 2024 carryover; Schedule P
 * (540) Section A2 line 6 uses part of it and line 26 carries the rest. Line
 * 27 recaptures the credit of an employee let go, and Form 540 line 63 adds
 * it. Form 540 line 43 takes the credit. No answer key: the expected values
 * are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { bodewhinDecisions } from "./decisions.js";
import { bodewhinExpected } from "./expected.js";
import { BODEWHIN_TAX_YEAR, BODEWHIN_USER_ID, bodewhinFacts } from "./facts.js";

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
  "form-3554",
  "form-540",
];

export const bodewhinScenario: Scenario = {
  name: "bodewhin",
  description:
    "Single Fresno machine shop owner with the New Employment Credit (three qualified hires, a partial applicable percentage, a K-1 credit, a 2024 carryover, a recapture): FTB 3554 line 25a from Schedule P (540) Section A2 line 6, a carryover on line 26, Form 540 lines 43 and 63.",
  taxYear: BODEWHIN_TAX_YEAR,
  userId: BODEWHIN_USER_ID,
  verification: "unverified",
  facts: bodewhinFacts,
  decisions: bodewhinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: bodewhinExpected(formId),
    goldenPdfPath: lockedGoldenPath("bodewhin", formId),
  })),
};
