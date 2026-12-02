/*
 * A made-up married couple in Texas (README.md): a railroad engineer whose W-2
 * reports railroad retirement (RRTA) compensation in box 14, and a spouse with
 * Medicare wages over $200,000. Form 8959 Parts I, III, IV and V, Schedule 2
 * line 11 and Form 1040 line 25c. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { guybonDecisions } from "./decisions.js";
import { guybonExpected } from "./expected.js";
import { GUYBON_TAX_YEAR, GUYBON_USER_ID, guybonFacts } from "./facts.js";

const FORM_IDS = ["form-8959", "schedule-2", "form-1040"];

export const guybonScenario: Scenario = {
  name: "guybon",
  description:
    "MFJ TX couple: a railroad W-2 with RRTA compensation in box 14 and a spouse's W-2 over $200,000 (Form 8959 Parts I, III and V; Schedule 2 line 11; Form 1040 line 25c).",
  verification: "unverified",
  taxYear: GUYBON_TAX_YEAR,
  userId: GUYBON_USER_ID,
  facts: guybonFacts,
  decisions: guybonDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: guybonExpected(formId),
    goldenPdfPath: lockedGoldenPath("guybon", formId),
  })),
};
