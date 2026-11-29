/*
 * A made-up taxpayer (README.md): a single Nevada resident all year whose
 * survey firm (Schedule C) works inside and outside California. Schedule R
 * (California) apportions its income by the single-sales factor, and
 * Schedule CA (540NR) line 3 column E takes line 18b. UNVERIFIED: no answer
 * key; the expected values are engine output checked by hand, so a failure
 * means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { paedrigDecisions } from "./decisions.js";
import { paedrigExpected } from "./expected.js";
import { PAEDRIG_TAX_YEAR, PAEDRIG_USER_ID, paedrigFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-r-ca",
  "schedule-ca-540nr",
  "form-540nr",
];

export const paedrigScenario: Scenario = {
  name: "paedrig",
  description:
    "Single Nevada resident all year with a survey firm inside and outside California: Schedule R (California) Side 1 lines 17 to 18b, Schedule R-1 Part A and Schedule R-2, and Schedule CA (540NR) line 3 column E equal to line 18b.",
  taxYear: PAEDRIG_TAX_YEAR,
  userId: PAEDRIG_USER_ID,
  verification: "unverified",
  facts: paedrigFacts,
  decisions: paedrigDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: paedrigExpected(formId),
    goldenPdfPath: lockedGoldenPath("paedrig", formId),
  })),
};
