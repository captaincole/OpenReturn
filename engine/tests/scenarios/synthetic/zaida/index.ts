/*
 * A made-up single filer, a full-year California resident (README.md), who
 * amends her 2025 California return to correct the withholding. Schedule X
 * reconciles the corrected Form 540 with the original return's refund and the
 * payment made after it. No answer key: the expected values are hand-checked,
 * locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { zaidaDecisions } from "./decisions.js";
import { zaidaExpected } from "./expected.js";
import { ZAIDA_TAX_YEAR, ZAIDA_USER_ID, zaidaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-540", "schedule-x"];

export const zaidaScenario: Scenario = {
  name: "zaida",
  description:
    "Single Sacramento filer who amends her 2025 Form 540 for a withholding error: Schedule X Part I (an additional refund, part applied to 2026) and Part II.",
  taxYear: ZAIDA_TAX_YEAR,
  userId: ZAIDA_USER_ID,
  verification: "unverified",
  facts: zaidaFacts,
  decisions: zaidaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: zaidaExpected(formId),
    goldenPdfPath: lockedGoldenPath("zaida", formId),
  })),
};
