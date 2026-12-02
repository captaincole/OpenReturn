/*
 * A made-up single filer in Washington (README.md): a W-2, a 1099-INT with
 * private activity bond interest, a trust's Schedule K-1 (Form 1041) with box 12
 * AMT items, a pre-2018 NOL carryover, a houseboat loan on Form 1098, and the
 * Form 6251 adjustments Ulin states. Itemizes. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { ulinDecisions } from "./decisions.js";
import { ulinExpected } from "./expected.js";
import { ULIN_TAX_YEAR, ULIN_USER_ID, ulinFacts } from "./facts.js";

const FORM_IDS = [
  "form-6251",
  "schedule-1",
  "schedule-2",
  "schedule-a",
  "schedule-b",
  "form-8960",
  "form-1040",
];

export const ulinScenario: Scenario = {
  name: "ulin",
  description:
    "Single WA filer: Form 6251 with every Part I line a stated or K-1 amount can fill (lines 2b, 2d to 2g, 2j to 2r, 2t, 3), a trust K-1 box 12, a pre-2018 NOL, a houseboat mortgage; AMT on Schedule 2 line 2.",
  verification: "unverified",
  taxYear: ULIN_TAX_YEAR,
  userId: ULIN_USER_ID,
  facts: ulinFacts,
  decisions: ulinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: ulinExpected(formId),
    goldenPdfPath: lockedGoldenPath("ulin", formId),
  })),
};
