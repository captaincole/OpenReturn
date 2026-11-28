/*
 * A made-up married couple in Washington who both died in 2025 (README.md).
 * Their daughter files the final joint return and claims the refund: two
 * Forms 1310 on line C, one for each spouse, and the Form 1040 "Deceased" box
 * with both dates. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { demiraDecisions } from "./decisions.js";
import { demiraExpected } from "./expected.js";
import { DEMIRA_TAX_YEAR, DEMIRA_USER_ID, demiraFacts } from "./facts.js";

const FORM_IDS = ["form-1310", "form-1040"];

export const demiraScenario: Scenario = {
  name: "demira",
  description:
    "MFJ WA couple who both died in 2025; their daughter files and claims the refund (two Forms 1310 on line C with Part II, the Form 1040 Deceased box with both dates).",
  verification: "unverified",
  taxYear: DEMIRA_TAX_YEAR,
  userId: DEMIRA_USER_ID,
  facts: demiraFacts,
  decisions: demiraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: demiraExpected(formId),
    goldenPdfPath: lockedGoldenPath("demira", formId),
  })),
};
