/*
 * A made-up single filer in Texas (README.md): a homebuilder who had three
 * rental buildings built in 2025 and leased all eight units, and a Schedule
 * K-1 (Form 1065) with the energy efficient home credit (box 15 code AM).
 * Form 8908 items A to E, lines 1, 3 to 8, Parts II and III; each home's
 * credit lowers its building's basis on Form 4562 and Schedule E; Form 3800
 * line 1p and Schedule 3 line 6a. A Form 7220 for each fourplex unit on
 * line 3 or 4. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { edelleDecisions } from "./decisions.js";
import { edelleExpected } from "./expected.js";
import { EDELLE_TAX_YEAR, EDELLE_USER_ID, edelleFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-7220",
  "form-8908",
  "form-4562",
  "schedule-e",
  "schedule-1",
  "form-6251",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const edelleScenario: Scenario = {
  name: "edelle",
  description:
    "Single TX homebuilder who leased eight new energy efficient homes in three buildings and holds a K-1 with code AM: Form 8908 lines 1 and 3-8, Parts II and III, the basis reduction on Form 4562 and Schedule E, Form 3800 line 1p, Schedule 3 line 6a, Form 7220 for each fourplex unit.",
  verification: "unverified",
  taxYear: EDELLE_TAX_YEAR,
  userId: EDELLE_USER_ID,
  facts: edelleFacts,
  decisions: edelleDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: edelleExpected(formId),
    goldenPdfPath: lockedGoldenPath("edelle", formId),
  })),
};
