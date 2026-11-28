/*
 * A made-up taxpayer (README.md): single, a full-year California resident and
 * an enrolled member of a made-up California tribe, who lives on her tribe's
 * rancheria. FTB 3504 lists her exempt wages and per capita income; Schedule CA
 * (540) takes them off on lines 1a and 8z, column B. No answer key: the
 * expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { zarineDecisions } from "./decisions.js";
import { zarineExpected } from "./expected.js";
import { ZARINE_TAX_YEAR, ZARINE_USER_ID, zarineFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-1", "form-1040", "schedule-ca", "form-3504", "form-540"];

export const zarineScenario: Scenario = {
  name: "zarine",
  description:
    "Single enrolled tribal member on her tribe's rancheria: exempt casino and tribal government wages and per capita income (FTB 3504), Schedule CA lines 1a and 8z column B, one taxable W-2.",
  taxYear: ZARINE_TAX_YEAR,
  userId: ZARINE_USER_ID,
  verification: "unverified",
  facts: zarineFacts,
  decisions: zarineDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: zarineExpected(formId),
    goldenPdfPath: lockedGoldenPath("zarine", formId),
  })),
};
