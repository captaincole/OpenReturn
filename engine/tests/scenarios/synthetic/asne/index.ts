/*
 * A made-up single owner in Texas (README.md) of a Norwegian mapping company
 * that is a foreign disregarded entity: Form 8858 with Schedules C (the box
 * checked, each line translated at the average rate), C-1, F, G, H and J, and
 * the company's income on Schedule C from its own facts. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { asneDecisions } from "./decisions.js";
import { asneExpected } from "./expected.js";
import { ASNE_TAX_YEAR, ASNE_USER_ID, asneFacts } from "./facts.js";

const FORM_IDS = [
  "form-8858",
  "schedule-c",
  "schedule-se",
  "schedule-b",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
];

export const asneScenario: Scenario = {
  name: "asne",
  description:
    "Single TX owner of a Norwegian AS that is a foreign disregarded entity (NOK): Form 8858 Schedules C, C-1, F, G, H and J at the IRS 2025 average rate; the income on Schedule C from its own facts.",
  verification: "unverified",
  taxYear: ASNE_TAX_YEAR,
  userId: ASNE_USER_ID,
  facts: asneFacts,
  decisions: asneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: asneExpected(formId),
    goldenPdfPath: lockedGoldenPath("asne", formId),
  })),
};
