/*
 * A made-up single filer in Texas (README.md): a consultant who takes three
 * positions contrary to Treasury regulations and discloses them on two Forms
 * 8275-R, one for her own items and one for a partnership's. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { selandeDecisions } from "./decisions.js";
import { selandeExpected } from "./expected.js";
import { SELANDE_TAX_YEAR, SELANDE_USER_ID, selandeFacts } from "./facts.js";

const FORM_IDS = [
  "form-8275-r",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "form-172",
  "form-8995",
  "schedule-1",
  "schedule-2",
  "form-1040",
];

export const selandeScenario: Scenario = {
  name: "selande",
  description:
    "Single TX filer with a consulting business and a partnership loss: two Forms 8275-R, her own two items (one amount read from Schedule C line 16b) and a pass-through item with Part III (read from Schedule E line 28), explanations continued in Part IV.",
  verification: "unverified",
  taxYear: SELANDE_TAX_YEAR,
  userId: SELANDE_USER_ID,
  facts: selandeFacts,
  decisions: selandeDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: selandeExpected(formId),
    goldenPdfPath: lockedGoldenPath("selande", formId),
  })),
};
