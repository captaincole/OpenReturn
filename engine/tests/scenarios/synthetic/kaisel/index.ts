/*
 * A made-up single filer in Washington (README.md): back from work abroad, with
 * 2025 changes to the German, UK, Japanese and Swiss taxes of the 2023 and
 * 2024 returns. Schedule C (Form 1116) in two copies (general; treaty, Germany), all
 * five parts. Federal only. UNVERIFIED: no answer key; the expected values
 * are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { kaiselDecisions } from "./decisions.js";
import { kaiselExpected } from "./expected.js";
import { KAISEL_TAX_YEAR, KAISEL_USER_ID, kaiselFacts } from "./facts.js";

const FORM_IDS = ["form-1116-schedule-c", "form-1040"];

export const kaiselScenario: Scenario = {
  name: "kaisel",
  description:
    "Single WA filer with 2025 foreign tax redeterminations for 2023 and 2024 (Schedule C (Form 1116), general and passive copies, Parts I–V).",
  verification: "unverified",
  taxYear: KAISEL_TAX_YEAR,
  userId: KAISEL_USER_ID,
  facts: kaiselFacts,
  decisions: kaiselDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: kaiselExpected(formId),
    goldenPdfPath: lockedGoldenPath("kaisel", formId),
  })),
};
