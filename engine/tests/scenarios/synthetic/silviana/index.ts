/*
 * A made-up single filer in Texas (README.md): a 1.5 MW solar array that takes
 * the 30% energy credit for meeting the prevailing wage and apprenticeship
 * requirements. Form 7220 reports its payrolls and figures two penalties;
 * Form 3468 claims the credit because Form 7220 covers the array, and Form 4255
 * takes the penalties onto Schedule 2. Federal only. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { silvianaDecisions } from "./decisions.js";
import { silvianaExpected } from "./expected.js";
import { SILVIANA_TAX_YEAR, SILVIANA_USER_ID, silvianaFacts } from "./facts.js";

const FORM_IDS = [
  "form-7220",
  "form-3468",
  "form-4255",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
  "schedule-1",
  "schedule-c",
  "schedule-se",
  "form-8959",
  "form-8995-a",
];

export const silvianaScenario: Scenario = {
  name: "silviana",
  description:
    "Single TX filer with a 1.5 MW solar array: Form 7220 (Parts II to IV, a $5,000 prevailing wage penalty and a $2,000 apprenticeship penalty), Form 3468 Part VI at 30%, Form 4255 columns (o)(3) and (p)(3), Schedule 2 line 17z.",
  verification: "unverified",
  taxYear: SILVIANA_TAX_YEAR,
  userId: SILVIANA_USER_ID,
  facts: silvianaFacts,
  decisions: silvianaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: silvianaExpected(formId),
    goldenPdfPath: lockedGoldenPath("silviana", formId),
  })),
};
