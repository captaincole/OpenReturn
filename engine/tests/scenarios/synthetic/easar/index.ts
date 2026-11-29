/*
 * A made-up single filer in Washington (README.md): H-1B work, then an F-1
 * student from June 2025. A U.S. resident in 2024 who meets the substantial
 * presence test again without the student days, so a resident all year:
 * Form 1040 with Form 8843 attached (Parts I and III). Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { easarDecisions } from "./decisions.js";
import { easarExpected } from "./expected.js";
import { EASAR_TAX_YEAR, EASAR_USER_ID, easarFacts } from "./facts.js";

const FORM_IDS = ["form-8843", "form-1040"];

export const easarScenario: Scenario = {
  name: "easar",
  description:
    "Single WA filer: H-1B wages, then an F-1 student from June 2025; resident all year (resident in 2024, test met without the student days); Form 8843 Parts I and III with Form 1040.",
  verification: "unverified",
  taxYear: EASAR_TAX_YEAR,
  userId: EASAR_USER_ID,
  facts: easarFacts,
  decisions: easarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: easarExpected(formId),
    goldenPdfPath: lockedGoldenPath("easar", formId),
  })),
};
