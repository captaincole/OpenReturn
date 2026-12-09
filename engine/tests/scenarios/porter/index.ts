/*
 * Publicly disclosed 2025 federal return (Katherine Porter): Head of Household
 * with two W-2s (excess Social Security tax withheld), author Schedule C + SE,
 * SEP contribution, itemized deductions under the 2025 SALT cap, Form 8959,
 * Form 8960, and Form 8995-A. Federal only.
 */

import { lockedGoldenPath } from "../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../types.js";
import { porterDecisions } from "./decisions.js";
import { porterExpected } from "./expected.js";
import { PORTER_TAX_YEAR, PORTER_USER_ID, porterFacts } from "./facts.js";

const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-a",
  "form-8959",
  "form-8960",
  "form-8995-a",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const porterScenario: Scenario = {
  name: "porter",
  description:
    "HOH filer: two W-2s with excess SS withholding, author Schedule C/SE, SEP deduction, Schedule A ($46,925), Form 8959, Form 8960, Form 8995-A → $4,950 refund.",
  taxYear: PORTER_TAX_YEAR,
  preparer: { kind: "software", name: "Intuit TurboTax" },
  userId: PORTER_USER_ID,
  facts: porterFacts,
  decisions: porterDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: porterExpected(formId),
    goldenPdfPath: lockedGoldenPath("porter", formId),
  })),
};
