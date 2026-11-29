/*
 * Made-up taxpayer (README.md): a single full-year California resident whose
 * prison inmate labor credit is more than the $5,000,000 business credit
 * limit lets her use. FTB 3507 line 6c holds the disallowed part, and she
 * elects it refundable on FTB 3870 (line 1a, lines 2 and 3). No answer key:
 * the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { yoeliDecisions } from "./decisions.js";
import { yoeliExpected } from "./expected.js";
import { YOELI_TAX_YEAR, YOELI_USER_ID, yoeliFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3507",
  "form-3870",
  "form-540",
];

export const yoeliScenario: Scenario = {
  name: "yoeli",
  description:
    "Single Palo Alto filer whose prison inmate labor credit (two K-1s and a 2024 carryover) is above the $5,000,000 business credit limit: FTB 3507 line 6c and the FTB 3870 election (line 1a, lines 2 and 3).",
  taxYear: YOELI_TAX_YEAR,
  userId: YOELI_USER_ID,
  verification: "unverified",
  facts: yoeliFacts,
  decisions: yoeliDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: yoeliExpected(formId),
    goldenPdfPath: lockedGoldenPath("yoeli", formId),
  })),
};
