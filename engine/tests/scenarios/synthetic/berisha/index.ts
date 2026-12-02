/*
 * A made-up single filer in Nevada (README.md): a family daycare in the home
 * she owns, used for daycare part of the time (Form 8829 lines 4–7), with the
 * mortgage interest and real estate taxes on lines 16 and 17 (the standard
 * deduction), the home's depreciation (Part III), both carryovers from 2024 and
 * a depreciation carryover to 2026. Federal only. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { berishaDecisions } from "./decisions.js";
import { berishaExpected } from "./expected.js";
import { BERISHA_TAX_YEAR, BERISHA_USER_ID, berishaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8829", "schedule-c", "schedule-1", "form-8995", "form-1040"];

export const berishaScenario: Scenario = {
  name: "berisha",
  description:
    "Single NV filer: a family daycare in her owned home (Form 8829 daycare lines 4–7, mortgage interest and taxes on lines 16–17, Part III depreciation, carryovers in and out; Schedule C line 30) and a W-2.",
  verification: "unverified",
  taxYear: BERISHA_TAX_YEAR,
  userId: BERISHA_USER_ID,
  facts: berishaFacts,
  decisions: berishaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: berishaExpected(formId),
    goldenPdfPath: lockedGoldenPath("berisha", formId),
  })),
};
