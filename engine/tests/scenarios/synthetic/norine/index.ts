/*
 * A made-up single filer in Spokane (README.md): she buys a bookkeeping
 * practice on April 1, 2025, and runs it on Schedule C. Form 8594 as the
 * purchaser, with the residual method giving goodwill $30,000, and Classes VI
 * and VII amortized on Form 4562 line 42 into Schedule C Part V. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { norineDecisions } from "./decisions.js";
import { norineExpected } from "./expected.js";
import { NORINE_TAX_YEAR, NORINE_USER_ID, norineFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-8594",
  "form-4562",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "schedule-2",
  "form-1040",
];

export const norineScenario: Scenario = {
  name: "norine",
  description:
    "Single WA filer who buys a bookkeeping practice: Form 8594 as the purchaser (residual method, goodwill), Classes VI and VII amortized on Form 4562 line 42 into Schedule C Part V.",
  verification: "unverified",
  taxYear: NORINE_TAX_YEAR,
  userId: NORINE_USER_ID,
  facts: norineFacts,
  decisions: norineDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: norineExpected(formId),
    goldenPdfPath: lockedGoldenPath("norine", formId),
  })),
};
