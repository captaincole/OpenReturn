/*
 * A made-up single household employer in Reno, Nevada (README.md): three
 * household employees, unemployment contributions to Nevada and to California
 * (a credit reduction state), some paid late. Schedule H Parts I to III with
 * Section B and both line 23 worksheets; the total reaches Schedule 2 line 9.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { geoframDecisions } from "./decisions.js";
import { geoframExpected } from "./expected.js";
import { GEOFRAM_TAX_YEAR, GEOFRAM_USER_ID, geoframFacts } from "./facts.js";

const FORM_IDS = ["schedule-h", "schedule-2", "form-8959", "form-1040"];

export const geoframScenario: Scenario = {
  name: "geofram",
  description:
    "Single NV household employer: three employees, Nevada and California (credit reduction) unemployment accounts, late contributions (Schedule H Parts I–III, Section B, Worksheets 1 and 2, Schedule 2 line 9).",
  verification: "unverified",
  taxYear: GEOFRAM_TAX_YEAR,
  userId: GEOFRAM_USER_ID,
  facts: geoframFacts,
  decisions: geoframDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: geoframExpected(formId),
    goldenPdfPath: lockedGoldenPath("geofram", formId),
  })),
};
