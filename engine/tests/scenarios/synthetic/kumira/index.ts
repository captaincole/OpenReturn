/*
 * Made-up taxpayer (README.md): a single full-year California resident with
 * a State Historic Rehabilitation Tax Credit for her principal residence,
 * limited by her tax: FTB 3835 lines 1 to 6, Form 540 line 43. No answer
 * key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { kumiraDecisions } from "./decisions.js";
import { kumiraExpected } from "./expected.js";
import { KUMIRA_TAX_YEAR, KUMIRA_USER_ID, kumiraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-3835", "form-540"];

export const kumiraScenario: Scenario = {
  name: "kumira",
  description:
    "Single Santa Cruz filer with a $22,000 State Historic Rehabilitation Tax Credit for her historic home, limited by her California tax: FTB 3835 carries the rest, Form 540 line 43.",
  taxYear: KUMIRA_TAX_YEAR,
  userId: KUMIRA_USER_ID,
  verification: "unverified",
  facts: kumiraFacts,
  decisions: kumiraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: kumiraExpected(formId),
    goldenPdfPath: lockedGoldenPath("kumira", formId),
  })),
};
