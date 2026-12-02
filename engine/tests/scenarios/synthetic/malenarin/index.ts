/*
 * A made-up taxpayer (README.md): a single Oregon resident all year with
 * California wages, a trail design practice partly in California, a pension
 * from a California county, alimony received and paid, a SEP, her own health
 * insurance and a traditional IRA. Schedule CA (540NR) column E figures the
 * nonresident's lines 5b, Section B line 2a and Section C lines 15 to 20.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { malenarinDecisions } from "./decisions.js";
import { malenarinExpected } from "./expected.js";
import { MALENARIN_TAX_YEAR, MALENARIN_USER_ID, malenarinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "schedule-3",
  "form-8606",
  "form-8880",
  "form-8995",
  "form-1040",
  "schedule-ca-540nr",
  "form-540nr",
];

export const malenarinScenario: Scenario = {
  name: "malenarin",
  description:
    "Single Oregon resident all year with California wages, a business partly in California, a California pension, alimony received and paid, a SEP, self-employed health insurance and an IRA: Schedule CA (540NR) column E figured for a nonresident (lines 5b, B2a, C15 to C20) and Part IV.",
  taxYear: MALENARIN_TAX_YEAR,
  userId: MALENARIN_USER_ID,
  verification: "unverified",
  facts: malenarinFacts,
  decisions: malenarinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: malenarinExpected(formId),
    goldenPdfPath: lockedGoldenPath("malenarin", formId),
  })),
};
