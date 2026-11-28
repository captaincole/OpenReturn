/*
 * A made-up single filer in Nevada (README.md): a W-2 employee who discloses
 * two reportable transactions on two Forms 8886. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { vashaDecisions } from "./decisions.js";
import { vashaExpected } from "./expected.js";
import { VASHA_TAX_YEAR, VASHA_USER_ID, vashaFacts } from "./facts.js";

const FORM_IDS = ["form-8886", "form-1040"];

export const vashaScenario: Scenario = {
  name: "vasha",
  description:
    "Single NV filer with W-2 wages who discloses two reportable transactions on Form 8886 (statements 1 and 2 of 2): a confidential transaction of interest through a partnership and a foreign trust, and a protective disclosure of a contractual protection transaction.",
  verification: "unverified",
  taxYear: VASHA_TAX_YEAR,
  userId: VASHA_USER_ID,
  facts: vashaFacts,
  decisions: vashaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: vashaExpected(formId),
    goldenPdfPath: lockedGoldenPath("vasha", formId),
  })),
};
