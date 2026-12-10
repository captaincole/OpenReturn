/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * runs a licensed cannabis retail store in Sacramento. The store is subject
 * to IRC 280E: Schedule C takes only the cost of goods sold, so the federal
 * profit is the gross profit, and Schedule SE, the QBI deduction and Form
 * 1040 follow it. Schedule CA (540) line 3 column B gives the expenses back
 * to a licensee, and FTB 4197 reports them. No answer key: the expected
 * values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { naleseanDecisions } from "./decisions.js";
import { naleseanExpected } from "./expected.js";
import { NALESEAN_TAX_YEAR, NALESEAN_USER_ID, naleseanFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8959",
  "form-8995-a",
  "form-1040",
  "schedule-ca",
  "form-540",
  "form-4197",
];

export const naleseanScenario: Scenario = {
  name: "nalesean",
  description:
    "Single Sacramento cannabis retailer subject to IRC 280E: Schedule C with cost of goods sold and no deductions, Schedule SE, Form 8959 and Form 8995-A on the larger profit, Schedule CA (540) line 3 column B giving the expenses back to a California licensee, Form 540 and FTB 4197.",
  taxYear: NALESEAN_TAX_YEAR,
  userId: NALESEAN_USER_ID,
  verification: "unverified",
  facts: naleseanFacts,
  decisions: naleseanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: naleseanExpected(formId),
    goldenPdfPath: lockedGoldenPath("nalesean", formId),
  })),
};
