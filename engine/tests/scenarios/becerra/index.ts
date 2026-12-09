/*
 * Publicly disclosed 2025 federal return (Xavier Becerra & Carolyn Reyes):
 * MFJ both 65+, two W-2s (codes H & K), interest, dividends with unrecaptured
 * §1250 gain, pension 1099-R, personal residence sale at nondeductible loss
 * (Form 8949 code L), two Schedule C/SE SSTB businesses, four Schedule E Part I
 * rental properties (multi-copy Schedule E + multi-copy Form 8995-A), Form 8959,
 * and Form 8960. Federal only.
 */

import { lockedGoldenPath } from "../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../types.js";
import { becerraDecisions } from "./decisions.js";
import { becerraExpected } from "./expected.js";
import { BECERRA_TAX_YEAR, BECERRA_USER_ID, becerraFacts } from "./facts.js";

const FORM_IDS = [
  "schedule-b",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "form-8949",
  "schedule-d",
  "schedule-1",
  "schedule-1-a",
  "form-8959",
  "form-8960",
  "form-8995-a",
  "schedule-2",
  "form-1040",
];

export const becerraScenario: Scenario = {
  name: "becerra",
  description:
    "MFJ 65+ filers: 4 Schedule E rentals (multi-copy Sch E & 8995-A), 2× Sch C/SE, W-2 codes H/K, pension, residence sale (code L), 8959/8960 → $7,110 owed.",
  taxYear: BECERRA_TAX_YEAR,
  preparer: { kind: "enrolled_agent", name: "Tax Specialty Plus" },
  userId: BECERRA_USER_ID,
  facts: becerraFacts,
  decisions: becerraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: becerraExpected(formId),
    goldenPdfPath: lockedGoldenPath("becerra", formId),
  })),
};
