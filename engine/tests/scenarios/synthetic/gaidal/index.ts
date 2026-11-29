/*
 * A made-up single filer in Texas (README.md) who prepares the Form 8825 of the
 * partnership she manages: eight rental properties (page 1 and page 2), a Form
 * 4797 gain and three K-1s the partnership received. Federal only. Form 8825
 * sends nothing to her Form 1040. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { gaidalDecisions } from "./decisions.js";
import { gaidalExpected } from "./expected.js";
import { GAIDAL_TAX_YEAR, GAIDAL_USER_ID, gaidalFacts } from "./facts.js";

const FORM_IDS = ["form-8825", "form-1040"];

export const gaidalScenario: Scenario = {
  name: "gaidal",
  description:
    "Single TX filer who prepares her partnership's Form 8825: eight rental properties across pages 1 and 2, a Form 4797 gain and three K-1s received (line 23); nothing reaches her Form 1040.",
  verification: "unverified",
  taxYear: GAIDAL_TAX_YEAR,
  userId: GAIDAL_USER_ID,
  facts: gaidalFacts,
  decisions: gaidalDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: gaidalExpected(formId),
    goldenPdfPath: lockedGoldenPath("gaidal", formId),
  })),
};
