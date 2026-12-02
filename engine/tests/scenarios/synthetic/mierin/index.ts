/*
 * A made-up single taxpayer in Florida (README.md): three rentals, two of them
 * passive without active participation, and furnishings of each rental sold on
 * Form 4797. Form 8582 adds the Form 4797 amounts to the rentals' rows and
 * splits each Part VII activity's unallowed loss among its forms in Part IX,
 * one copy for each activity; Schedule E line 22 takes the Schedule E share.
 * Form 4797 does not take its allowed loss yet, so its summary lines and
 * Schedule 1 lines 4 and 10 are a named gap, and AGI waits. Federal only. UNVERIFIED: no answer key; the expected values
 * are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { mierinDecisions } from "./decisions.js";
import { mierinExpected } from "./expected.js";
import { MIERIN_TAX_YEAR, MIERIN_USER_ID, mierinFacts } from "./facts.js";

const FORM_IDS = ["form-8582", "schedule-e", "form-4797", "schedule-1", "form-1040", "form-172"];

export const mierinScenario: Scenario = {
  name: "mierin",
  description:
    "Single FL filer: three rentals and Form 4797 sales of their furnishings; Form 8582 Parts IV, V, VII and IX (two copies) with the Form 4797 amounts; Schedule E line 22 from Part IX; Form 4797's summary and Schedule 1 lines 4 and 10 are a named gap.",
  verification: "unverified",
  taxYear: MIERIN_TAX_YEAR,
  userId: MIERIN_USER_ID,
  facts: mierinFacts,
  decisions: mierinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: mierinExpected(formId),
    goldenPdfPath: lockedGoldenPath("mierin", formId),
  })),
};
