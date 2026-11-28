/*
 * A made-up single filer in Texas (README.md): a management consulting firm
 * (Schedule C) and shares of a physical therapy and a wealth management S
 * corporation, three specified service trades or businesses, with taxable
 * income in the phase-in range.
 * Schedule A (Form 8995-A) and Form 8995-A. Federal only. UNVERIFIED: no answer
 * key; the expected values are engine output checked by hand, so a failure
 * means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { feraDecisions } from "./decisions.js";
import { feraExpected } from "./expected.js";
import { FERA_TAX_YEAR, FERA_USER_ID, feraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995-a-schedule-a",
  "form-8995-a",
  "schedule-2",
  "form-1040",
];

export const feraScenario: Scenario = {
  name: "fera",
  description:
    "Single TX filer with a consulting firm (Schedule C) and two S corporation K-1s, all SSTBs, in the QBI phase-in range: every Part I line of Schedule A (Form 8995-A) in columns A to C, and Form 8995-A lines 2, 4 and 7 from it, with Part III in column A.",
  verification: "unverified",
  taxYear: FERA_TAX_YEAR,
  userId: FERA_USER_ID,
  facts: feraFacts,
  decisions: feraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: feraExpected(formId),
    goldenPdfPath: lockedGoldenPath("fera", formId),
  })),
};
