/*
 * A made-up single filer in Florida (README.md): an accrual-method cattle
 * ranch (Schedule F) and a rental house (Schedule E) with three Forms 3115
 * for 2025: a non-automatic farm inventory change taken in one year by the
 * $50,000 de minimis election (Schedule D, Part II), unclaimed farm equipment
 * depreciation under examination and before Appeals with a prior change's
 * remaining adjustment (Schedule E, line 27), and unclaimed depreciation of
 * the rental (Schedule E). Schedule F lines 43 and 32 and Schedule E line 19
 * take the 2025 parts.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { hadnanDecisions } from "./decisions.js";
import { hadnanExpected } from "./expected.js";
import { HADNAN_TAX_YEAR, HADNAN_USER_ID, hadnanFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-3115",
  "schedule-f",
  "form-8582",
  "schedule-e",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "schedule-2",
  "form-1040",
];

export const hadnanScenario: Scenario = {
  name: "hadnan",
  description:
    "Single FL rancher (accrual) with a rental house: three Forms 3115 (a non-automatic farm inventory change under the de minimis election, farm equipment depreciation under examination and before Appeals with line 27, rental depreciation); Schedule F lines 43 and 32 and Schedule E line 19 take the 2025 parts.",
  verification: "unverified",
  taxYear: HADNAN_TAX_YEAR,
  userId: HADNAN_USER_ID,
  facts: hadnanFacts,
  decisions: hadnanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: hadnanExpected(formId),
    goldenPdfPath: lockedGoldenPath("hadnan", formId),
  })),
};
