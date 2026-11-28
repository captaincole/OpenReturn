/*
 * A made-up single filer in Austin, Texas (README.md): a spirits wholesaler
 * (Schedule C) with a federal wholesaler's permit, and a K-1 code AL. Form
 * 8906 lines 1 to 5, Form 3800 line 1n with two sources, Schedule 3 line 6a.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { chelDecisions } from "./decisions.js";
import { chelExpected } from "./expected.js";
import { CHEL_TAX_YEAR, CHEL_USER_ID, chelFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-8906",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995",
  "form-6251",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const chelScenario: Scenario = {
  name: "chel",
  description:
    "Single TX spirits wholesaler with bottled cases bought from the bottlers and a K-1 code AL: Form 8906 lines 1 to 5, Form 3800 line 1n, Schedule 3 line 6a.",
  verification: "unverified",
  taxYear: CHEL_TAX_YEAR,
  userId: CHEL_USER_ID,
  facts: chelFacts,
  decisions: chelDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: chelExpected(formId),
    goldenPdfPath: lockedGoldenPath("chel", formId),
  })),
};
