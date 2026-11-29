/*
 * A made-up single filer in Washington (README.md): a W-2 from a U.S.
 * software company, and 40% of an Irish company that shares the cost of
 * developing software with it under two cost sharing arrangements. Form 5471
 * (Category 5a) and two copies of Schedule G-1. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { sammaelDecisions } from "./decisions.js";
import { sammaelExpected } from "./expected.js";
import { SAMMAEL_TAX_YEAR, SAMMAEL_USER_ID, sammaelFacts } from "./facts.js";

const FORM_IDS = ["form-5471-schedule-g-1", "form-5471", "form-1040"];

export const sammaelScenario: Scenario = {
  name: "sammael",
  description:
    "Single WA filer: a W-2 and 40% of an Irish CFC (Category 5a) in two cost sharing arrangements; Schedule G-1 in two copies (a RAB share updated mid-year, platform contributions, an arrangement joined in 2025).",
  verification: "unverified",
  taxYear: SAMMAEL_TAX_YEAR,
  userId: SAMMAEL_USER_ID,
  facts: sammaelFacts,
  decisions: sammaelDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: sammaelExpected(formId),
    goldenPdfPath: lockedGoldenPath("sammael", formId),
  })),
};
