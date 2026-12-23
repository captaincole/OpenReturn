/*
 * A made-up couple in Nevada (README.md): only the spouse contributes to a
 * traditional IRA, so the spouse's column of the IRA Deduction Worksheet gives
 * Schedule 1 line 20, and the spouse's Form 8606 has the rest. Federal only.
 * UNVERIFIED: no answer key; the values were worked by hand from the
 * instructions before the engine ran (README.md).
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { estandaDecisions } from "./decisions.js";
import { estandaExpected } from "./expected.js";
import { ESTANDA_TAX_YEAR, ESTANDA_USER_ID, estandaFacts } from "./facts.js";

const FORM_IDS = ["schedule-1", "form-1040", "form-8606"];

export const estandaScenario: Scenario = {
  name: "estanda",
  description:
    "Joint NV filers: only the spouse contributes to a traditional IRA ($8,000 at 53, with a plan at work). Income of $133,615 is inside the joint phase-out, so $4,960 is deducted on Schedule 1 line 20 and $3,040 goes on the spouse's Form 8606.",
  verification: "unverified",
  taxYear: ESTANDA_TAX_YEAR,
  userId: ESTANDA_USER_ID,
  facts: estandaFacts,
  decisions: estandaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: estandaExpected(formId),
    goldenPdfPath: lockedGoldenPath("estanda", formId),
  })),
};
