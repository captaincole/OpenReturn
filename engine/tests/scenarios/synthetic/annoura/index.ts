/*
 * Made-up taxpayers (README.md): registered domestic partners in San Luis
 * Obispo. Annoura's own federal return is single; Alliandre's is stated. The
 * California return is married/RDP filing jointly, so Schedule RDP recalculates
 * the federal AGI and Form 540 line 13 takes its line 27, column D. No answer
 * key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { annouraDecisions } from "./decisions.js";
import { annouraExpected } from "./expected.js";
import { ANNOURA_TAX_YEAR, ANNOURA_USER_ID, annouraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8949",
  "schedule-d",
  "schedule-b",
  "schedule-1",
  "form-1040",
  "schedule-rdp",
  "schedule-ca",
  "form-540",
];

export const annouraScenario: Scenario = {
  name: "annoura",
  description:
    "RDP couple, single federal returns and a joint California return: Schedule RDP with the capital loss limit, taxable social security and student loan interest figured again for the couple, stated rental and imputed-income adjustments; Form 540 line 13 and Schedule CA column A from line 27, column D.",
  taxYear: ANNOURA_TAX_YEAR,
  userId: ANNOURA_USER_ID,
  verification: "unverified",
  facts: annouraFacts,
  decisions: annouraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: annouraExpected(formId),
    goldenPdfPath: lockedGoldenPath("annoura", formId),
  })),
};
