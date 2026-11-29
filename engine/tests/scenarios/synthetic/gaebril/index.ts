/*
 * A made-up single filer in Texas (README.md): a sign contractor (Schedule C)
 * that files three Forms 3115 for 2025: cash to accrual (Schedule A, a
 * positive adjustment over 4 years), unclaimed depreciation (Schedule E, a
 * negative adjustment), and a non-automatic change in contract cost
 * allocation under examination (Schedule D, Parts I and III). Schedule C
 * line 6 and Part V take the 2025 parts. Federal only. UNVERIFIED: no answer
 * key; the expected values are engine output checked by hand, so a failure
 * means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { gaebrilDecisions } from "./decisions.js";
import { gaebrilExpected } from "./expected.js";
import { GAEBRIL_TAX_YEAR, GAEBRIL_USER_ID, gaebrilFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-3115",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "schedule-2",
  "form-1040",
];

export const gaebrilScenario: Scenario = {
  name: "gaebril",
  description:
    "Single TX sign contractor: three Forms 3115 (cash to accrual over 4 years, unclaimed truck depreciation, a non-automatic contract cost change under examination); Schedule C line 6 and Part V take the 2025 parts of the section 481(a) adjustments.",
  verification: "unverified",
  taxYear: GAEBRIL_TAX_YEAR,
  userId: GAEBRIL_USER_ID,
  facts: gaebrilFacts,
  decisions: gaebrilDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: gaebrilExpected(formId),
    goldenPdfPath: lockedGoldenPath("gaebril", formId),
  })),
};
