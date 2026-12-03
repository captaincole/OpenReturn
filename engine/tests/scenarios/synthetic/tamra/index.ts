/*
 * A made-up single filer in Texas (README.md): a U.S. shareholder of a
 * controlled foreign corporation who makes a section 962 election and files
 * Form 8993 for the GILTI part of the section 250 deduction: Parts I and II are
 * blank (decision 8993-3). Form 1040 line 16 adds the section 962 tax from
 * lines 24 and 29: (420,000 − 150,000) × 21% = 56,700. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { tamraDecisions } from "./decisions.js";
import { tamraExpected } from "./expected.js";
import { TAMRA_TAX_YEAR, TAMRA_USER_ID, tamraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8993", "form-1040"];

export const tamraScenario: Scenario = {
  name: "tamra",
  description:
    "Single TX trade consultant with a section 962 election: Form 8993 Part III figures the GILTI deduction with its section 78 amount, Parts I and II are blank, and Form 1040 line 16 adds the section 962 tax of 56,700 (box 3 “962”).",
  verification: "unverified",
  taxYear: TAMRA_TAX_YEAR,
  userId: TAMRA_USER_ID,
  facts: tamraFacts,
  decisions: tamraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: tamraExpected(formId),
    goldenPdfPath: lockedGoldenPath("tamra", formId),
  })),
};
