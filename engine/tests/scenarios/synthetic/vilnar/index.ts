/*
 * A made-up married couple in Nevada (README.md): two W-2s, and each spouse
 * asks the IRS for letters in an accessible format, so the return files two
 * Forms 9000 (braille, audio). Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { vilnarDecisions } from "./decisions.js";
import { vilnarExpected } from "./expected.js";
import { VILNAR_TAX_YEAR, VILNAR_USER_ID, vilnarFacts } from "./facts.js";

const FORM_IDS = ["form-9000", "form-1040"];

export const vilnarScenario: Scenario = {
  name: "vilnar",
  description:
    "MFJ NV couple: two W-2s; each spouse elects an accessible format for IRS letters (two Forms 9000: braille, audio MP3).",
  verification: "unverified",
  taxYear: VILNAR_TAX_YEAR,
  userId: VILNAR_USER_ID,
  facts: vilnarFacts,
  decisions: vilnarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: vilnarExpected(formId),
    goldenPdfPath: lockedGoldenPath("vilnar", formId),
  })),
};
