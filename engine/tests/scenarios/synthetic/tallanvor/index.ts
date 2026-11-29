/*
 * A made-up single filer in Florida (README.md): a W-2, and a Portuguese
 * company in which he crossed 10% in 2025 while he is its director. Form 5471
 * for Categories 2 and 3, with separate Schedule O Parts I and II: his
 * purchases (one in euros), a constructive purchase, a gift, the company's
 * reorganization and an earlier one. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { tallanvorDecisions } from "./decisions.js";
import { tallanvorExpected } from "./expected.js";
import { TALLANVOR_TAX_YEAR, TALLANVOR_USER_ID, tallanvorFacts } from "./facts.js";

const FORM_IDS = ["form-5471-schedule-o", "form-5471", "form-1040"];

export const tallanvorScenario: Scenario = {
  name: "tallanvor",
  description:
    "Single FL filer: a W-2 and a Portuguese company he directs and crossed 10% of in 2025 (Form 5471 Categories 2 and 3, Schedule O Parts I and II).",
  verification: "unverified",
  taxYear: TALLANVOR_TAX_YEAR,
  userId: TALLANVOR_USER_ID,
  facts: tallanvorFacts,
  decisions: tallanvorDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: tallanvorExpected(formId),
    goldenPdfPath: lockedGoldenPath("tallanvor", formId),
  })),
};
