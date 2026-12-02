/*
 * A made-up single filer in Texas (README.md): a W-2, and the Dutch company
 * she owns in full. Separate Schedule E (Form 5471) in two separate
 * categories and a TOTAL schedule, with Schedule E-1. Separate Schedule I-1
 * gives Form 8992 its tested income, and the GILTI inclusion reaches
 * Schedule 1 line 8o. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { lanfearDecisions } from "./decisions.js";
import { lanfearExpected } from "./expected.js";
import { LANFEAR_TAX_YEAR, LANFEAR_USER_ID, lanfearFacts } from "./facts.js";

const FORM_IDS = [
  "form-5471-schedule-e",
  "form-5471",
  "form-5471-schedule-i-1",
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
];

export const lanfearScenario: Scenario = {
  name: "lanfear",
  description:
    "Single TX filer: a W-2 and a wholly owned Dutch CFC (Form 5471 and separate Schedule E in the general and passive categories plus TOTAL, with Schedule E-1), and separate Schedule I-1 to Form 8992: the GILTI inclusion on Schedule 1 line 8o.",
  verification: "unverified",
  taxYear: LANFEAR_TAX_YEAR,
  userId: LANFEAR_USER_ID,
  facts: lanfearFacts,
  decisions: lanfearDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: lanfearExpected(formId),
    goldenPdfPath: lockedGoldenPath("lanfear", formId),
  })),
};
