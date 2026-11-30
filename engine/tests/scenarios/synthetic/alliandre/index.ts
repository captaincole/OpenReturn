/*
 * A made-up single filer in Tennessee (README.md): a W-2, and 15% of a
 * foreign-controlled Dutch company (Category 5b). Form 5471 with separate
 * Schedule I-1; Schedule A (Form 8992) reads the company's line 6 from it,
 * and Form 8992's GILTI inclusion goes to Schedule 1 line 8o. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { alliandreDecisions } from "./decisions.js";
import { alliandreExpected } from "./expected.js";
import { ALLIANDRE_TAX_YEAR, ALLIANDRE_USER_ID, alliandreFacts } from "./facts.js";

/* The path from Schedule I-1 to Form 1040, upstreams first. */
const FORM_IDS = [
  "form-5471",
  "form-5471-schedule-i-1",
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
];

export const alliandreScenario: Scenario = {
  name: "alliandre",
  description:
    "Single TN filer: a W-2 and 15% of a foreign-controlled Dutch CFC (Category 5b): separate Schedule I-1 gives Schedule A (Form 8992) its line 6, and Form 8992's GILTI inclusion reaches Schedule 1 line 8o.",
  verification: "unverified",
  taxYear: ALLIANDRE_TAX_YEAR,
  userId: ALLIANDRE_USER_ID,
  facts: alliandreFacts,
  decisions: alliandreDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: alliandreExpected(formId),
    goldenPdfPath: lockedGoldenPath("alliandre", formId),
  })),
};
