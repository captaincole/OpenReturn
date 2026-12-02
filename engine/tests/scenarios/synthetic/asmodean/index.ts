/*
 * A made-up single filer in Nevada (README.md): a W-2, and the German company
 * he owns in full. Form 5471 with all six pages (Categories 4 and 5a) and
 * separate Schedule H: the company's current earnings and profits from its
 * Schedule C line 22, nine adjustments, the split by category of income, and
 * the translation at the average H.10 rate of 2025. Separate Schedule I-1
 * gives Form 8992 its tested income, and the GILTI inclusion reaches
 * Schedule 1 line 8o. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { asmodeanDecisions } from "./decisions.js";
import { asmodeanExpected } from "./expected.js";
import { ASMODEAN_TAX_YEAR, ASMODEAN_USER_ID, asmodeanFacts } from "./facts.js";

const FORM_IDS = [
  "form-5471-schedule-h",
  "form-5471",
  "form-5471-schedule-i-1",
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
];

export const asmodeanScenario: Scenario = {
  name: "asmodean",
  description:
    "Single NV filer: a W-2 and a wholly owned German CFC (Form 5471 and separate Schedule H: current E&P from Schedule C line 22, nine adjustments, general, passive and section 901(j) categories, translated at the 2025 average H.10 rate), and separate Schedule I-1 to Form 8992: the GILTI inclusion on Schedule 1 line 8o.",
  verification: "unverified",
  taxYear: ASMODEAN_TAX_YEAR,
  userId: ASMODEAN_USER_ID,
  facts: asmodeanFacts,
  decisions: asmodeanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: asmodeanExpected(formId),
    goldenPdfPath: lockedGoldenPath("asmodean", formId),
  })),
};
