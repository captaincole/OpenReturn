/*
 * A made-up single filer in Nevada (README.md): a W-2, residential clean energy
 * property with a fuel cell shared with a housemate and a 2024 carryforward
 * (Form 5695 Part I), and home improvements at four homes (Part II, both
 * sections). The tax limits Part I, which carries to 2026. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { barmellinDecisions } from "./decisions.js";
import { barmellinExpected } from "./expected.js";
import { BARMELLIN_TAX_YEAR, BARMELLIN_USER_ID, barmellinFacts } from "./facts.js";

const FORM_IDS = ["form-5695", "schedule-3", "form-1040"];

export const barmellinScenario: Scenario = {
  name: "barmellin",
  description:
    "Single NV filer: a W-2, every kind of Part I property with a shared fuel cell and a 2024 carryforward, and Part II at four homes (Form 5695 every part, Schedule 3 lines 5a and 5b, the tax limit and a carryforward to 2026).",
  verification: "unverified",
  taxYear: BARMELLIN_TAX_YEAR,
  userId: BARMELLIN_USER_ID,
  facts: barmellinFacts,
  decisions: barmellinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: barmellinExpected(formId),
    goldenPdfPath: lockedGoldenPath("barmellin", formId),
  })),
};
