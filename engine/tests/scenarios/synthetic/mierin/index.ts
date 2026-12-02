/*
 * A made-up single taxpayer in Florida (README.md): three rentals, two of them
 * passive without active participation, and furnishings of each rental sold on
 * Form 4797. Form 8582 adds the Form 4797 amounts to the rentals' rows and
 * splits each Part VII activity's unallowed loss among its forms in Part IX,
 * one copy for each activity; Schedule E line 22 takes the Schedule E share.
 * Form 4797 enters each allowed loss from Part IX column (e) on line 2 or 10,
 * so Schedule 1 line 4 and AGI total. Federal only. UNVERIFIED: no answer key; the expected values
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
    "Single FL filer: three rentals and Form 4797 sales of their furnishings; Form 8582 Parts IV, V, VII and IX (two copies) with the Form 4797 amounts; Schedule E line 22 and Form 4797 lines 2 and 10 from Part IX; Schedule 1 line 4 and AGI total.",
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
