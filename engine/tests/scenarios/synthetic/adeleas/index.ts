/*
 * A made-up married couple in Washington (README.md): a W-2, bank interest,
 * fund dividends, a nonqualified annuity (1099-R code D) and a trust K-1 with
 * box 14 code H, on a joint return made under a section 6013(g) election that
 * the couple also applies for the net investment income tax. Form 8960 lines
 * 3, 7 and 13 and its 6013(g) box. Federal only. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { adeleasDecisions } from "./decisions.js";
import { adeleasExpected } from "./expected.js";
import { ADELEAS_TAX_YEAR, ADELEAS_USER_ID, adeleasFacts } from "./facts.js";

const FORM_IDS = [
  "form-8960",
  "form-8959",
  "schedule-b",
  "schedule-1-a",
  "schedule-2",
  "form-1040",
];

export const adeleasScenario: Scenario = {
  name: "adeleas",
  description:
    "MFJ WA couple under a section 6013(g) election applied for the NIIT: W-2, 1099-INT, 1099-DIV, a 1099-R code D nonqualified annuity and a trust K-1 with box 14 code H (Form 8960 lines 3, 7, 13 and the 6013(g) box; Schedule 2 line 12).",
  verification: "unverified",
  taxYear: ADELEAS_TAX_YEAR,
  userId: ADELEAS_USER_ID,
  facts: adeleasFacts,
  decisions: adeleasDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: adeleasExpected(formId),
    goldenPdfPath: lockedGoldenPath("adeleas", formId),
  })),
};
