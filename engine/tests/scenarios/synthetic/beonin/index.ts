/*
 * A made-up single filer in Texas (README.md): seven noncash gifts, four on
 * Form 8283 Section A (a car with Form 1098-C, clothing, listed stock,
 * equipment) and three paintings to one museum on Section B (a fractional
 * interest with a restriction, a bargain sale, an item of $500 or less),
 * with Parts II to V. Schedule A line 12 takes them. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { beoninDecisions } from "./decisions.js";
import { beoninExpected } from "./expected.js";
import { BEONIN_TAX_YEAR, BEONIN_USER_ID, beoninFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8283", "schedule-a", "form-1040"];

export const beoninScenario: Scenario = {
  name: "beonin",
  description:
    "Single Austin filer with seven noncash gifts: Form 8283 Section A (a car with Form 1098-C, clothing, listed stock, equipment) and Section B (three paintings to one museum: a fractional interest with a restriction, a bargain sale, Part III, the appraiser and the donee), Schedule A line 12.",
  verification: "unverified",
  taxYear: BEONIN_TAX_YEAR,
  userId: BEONIN_USER_ID,
  facts: beoninFacts,
  decisions: beoninDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: beoninExpected(formId),
    goldenPdfPath: lockedGoldenPath("beonin", formId),
  })),
};
