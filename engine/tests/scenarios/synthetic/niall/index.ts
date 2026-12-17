/*
 * A made-up single filer in Nevada (README.md): a print shop owner (Schedule
 * C) who owns half of a leased warehouse (Schedule E). Form 7205 rows A to C:
 * the shop's new HVAC and lighting with the increased amount, the warehouse
 * lighting after a former owner's deduction (columns 2(e) and 2(f), half
 * ownership) and a retrofit of the shop's annex limited by its cost. Line 3
 * goes to Schedule C line 27a and Schedule E line 19, and the EECBP basis
 * goes down on Form 4562. Form 7220 reports row A's payrolls, so row A takes
 * the increased amount. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { niallDecisions } from "./decisions.js";
import { niallExpected } from "./expected.js";
import { NIALL_TAX_YEAR, NIALL_USER_ID, niallFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-7220",
  "form-7205",
  "form-4562",
  "schedule-c",
  "schedule-e",
  "form-8582",
  "schedule-se",
  "form-8995",
  "schedule-1",
  "schedule-2",
  "form-1040",
];

export const niallScenario: Scenario = {
  name: "niall",
  description:
    "Single NV print shop owner with half of a leased warehouse: Form 7205 rows A-C (increased amount, prior deductions and half ownership, a retrofit limited by cost), Schedule C line 27a, Schedule E line 19, the basis reduction on Form 4562, Form 7220 for row A.",
  verification: "unverified",
  taxYear: NIALL_TAX_YEAR,
  userId: NIALL_USER_ID,
  facts: niallFacts,
  decisions: niallDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: niallExpected(formId),
    goldenPdfPath: lockedGoldenPath("niall", formId),
  })),
};
