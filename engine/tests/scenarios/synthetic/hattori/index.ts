/*
 * A made-up single filer in Washington (README.md): a W-2, a landscape design
 * business on Schedule C, and a REIT fund's 1099-DIV with section 199A
 * dividends, against a REIT/PTP loss carried from her 2024 Form 8995. Form 8995
 * line 7 takes the carried loss off line 6. Federal only. UNVERIFIED: no answer
 * key; the expected values are engine output checked by hand, so a failure
 * means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { hattoriDecisions } from "./decisions.js";
import { hattoriExpected } from "./expected.js";
import { HATTORI_TAX_YEAR, HATTORI_USER_ID, hattoriFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-b",
  "schedule-c",
  "schedule-se",
  "form-8995",
  "schedule-1",
  "schedule-2",
  "form-1040",
];

export const hattoriScenario: Scenario = {
  name: "hattori",
  description:
    "Single WA filer: a W-2, a Schedule C business and a REIT fund's 1099-DIV (box 5), with a REIT/PTP loss carried from 2024 on Form 8995 line 7 (lines 6 to 9 and 17).",
  verification: "unverified",
  taxYear: HATTORI_TAX_YEAR,
  userId: HATTORI_USER_ID,
  facts: hattoriFacts,
  decisions: hattoriDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: hattoriExpected(formId),
    goldenPdfPath: lockedGoldenPath("hattori", formId),
  })),
};
