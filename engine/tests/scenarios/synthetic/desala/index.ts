/*
 * A made-up married couple in Texas (README.md): Desala's furniture restoration
 * shop (Schedule C) above the QBI phase-in range, a REIT fund's section 199A
 * dividends, and a REIT/PTP loss carried from last year that is larger than
 * them. Form 8995-A names both spouses, line 29 takes the carryforward, line 30
 * is 0 and line 40 carries the rest. Halvor has a W-2. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { desalaDecisions } from "./decisions.js";
import { desalaExpected } from "./expected.js";
import { DESALA_TAX_YEAR, DESALA_USER_ID, desalaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-b",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995-a",
  "form-8959",
  "form-8960",
  "schedule-2",
  "form-1040",
];

export const desalaScenario: Scenario = {
  name: "desala",
  description:
    "MFJ TX couple: a Schedule C shop above the QBI phase-in range, $3,000 of REIT dividends and a $5,000 REIT/PTP loss carryforward (Form 8995-A header names, lines 29, 30 and 40).",
  verification: "unverified",
  taxYear: DESALA_TAX_YEAR,
  userId: DESALA_USER_ID,
  facts: desalaFacts,
  decisions: desalaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: desalaExpected(formId),
    goldenPdfPath: lockedGoldenPath("desala", formId),
  })),
};
