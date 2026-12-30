/*
 * Synthetic (README.md): a made-up Yakima couple with a Marketplace plan whose
 * student daughter had to file her own return, so Form 8962 line 2b counts her pay.
 * UNVERIFIED: no answer key; the expected values were worked out by hand from
 * the forms and their instructions, then matched with the engine's output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { vayelleDecisions } from "./decisions.js";
import { vayelleExpected } from "./expected.js";
import { VAYELLE_TAX_YEAR, VAYELLE_USER_ID, vayelleFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8962", "schedule-2", "schedule-8812", "form-1040"];

export const vayelleScenario: Scenario = {
  name: "vayelle",
  description:
    "MFJ Washington couple with two W-2s, a Form 1095-A with advance payments and two dependents; the older one must file a return, so Form 8962 line 2b adds her modified AGI and part of the advance payments is repaid (synthetic).",
  verification: "unverified",
  taxYear: VAYELLE_TAX_YEAR,
  userId: VAYELLE_USER_ID,
  facts: vayelleFacts,
  decisions: vayelleDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: vayelleExpected(formId),
    goldenPdfPath: lockedGoldenPath("vayelle", formId),
  })),
};
