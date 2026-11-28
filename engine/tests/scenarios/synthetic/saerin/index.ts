/*
 * Made-up taxpayers (README.md): a married couple filing jointly, full-year
 * California residents whose home burned in a made-up January 2026 wildfire.
 * FTB 3872 asks for an additional relief period and is attached to Form 540.
 * No answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { saerinDecisions } from "./decisions.js";
import { saerinExpected } from "./expected.js";
import { SAERIN_TAX_YEAR, SAERIN_USER_ID, saerinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-540", "form-3872"];

export const saerinScenario: Scenario = {
  name: "saerin",
  description:
    "MFJ couple whose Paradise home burned in a made-up January 2026 fire: two W-2s, FTB 3872 Parts I and II attached to Form 540.",
  taxYear: SAERIN_TAX_YEAR,
  userId: SAERIN_USER_ID,
  verification: "unverified",
  facts: saerinFacts,
  decisions: saerinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: saerinExpected(formId),
    goldenPdfPath: lockedGoldenPath("saerin", formId),
  })),
};
