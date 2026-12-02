/*
 * A made-up single filer in Nevada (README.md): a W-2, a Schedule K-1 (Form
 * 1065) with box 15 code H, the tax a mutual fund paid on undistributed
 * capital gains, a 2025 repayment of 2024 wages under a claim of right, and a
 * payment with an extension. Schedule 3 lines 10, 13a, 13b, 14 and 15, Form
 * 1040 line 31. Federal only. UNVERIFIED: no answer key; the expected values
 * are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { rafelaDecisions } from "./decisions.js";
import { rafelaExpected } from "./expected.js";
import { RAFELA_TAX_YEAR, RAFELA_USER_ID, rafelaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-e", "schedule-1", "schedule-d", "schedule-3", "form-1040"];

export const rafelaScenario: Scenario = {
  name: "rafela",
  description:
    "Single NV filer: a W-2, a partnership K-1 with box 15 code H (undistributed capital gains tax), a section 1341 credit for repaid 2024 wages, and an extension payment; Schedule 3 lines 10, 13a, 13b, 14, 15 and Form 1040 line 31.",
  verification: "unverified",
  taxYear: RAFELA_TAX_YEAR,
  userId: RAFELA_USER_ID,
  facts: rafelaFacts,
  decisions: rafelaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: rafelaExpected(formId),
    goldenPdfPath: lockedGoldenPath("rafela", formId),
  })),
};
