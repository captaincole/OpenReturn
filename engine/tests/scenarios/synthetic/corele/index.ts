/*
 * A made-up single filer in Texas (README.md): a part-time W-2 and a residual
 * interest in a REMIC. Schedule E Part IV (lines 38 and 39), line 41 and
 * Schedule 1 line 5; the excess inclusion is larger than her taxable income
 * would otherwise be, so it sets Form 1040 line 15. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { coreleDecisions } from "./decisions.js";
import { coreleExpected } from "./expected.js";
import { CORELE_TAX_YEAR, CORELE_USER_ID, coreleFacts } from "./facts.js";

const FORM_IDS = ["schedule-e", "schedule-1", "form-1040"];

export const coreleScenario: Scenario = {
  name: "corele",
  description:
    "Single TX filer: a W-2 and a REMIC residual interest (Schedule E Part IV, line 39 to Schedule 1 line 5; the excess inclusion sets Form 1040 line 15).",
  verification: "unverified",
  taxYear: CORELE_TAX_YEAR,
  userId: CORELE_USER_ID,
  facts: coreleFacts,
  decisions: coreleDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: coreleExpected(formId),
    goldenPdfPath: lockedGoldenPath("corele", formId),
  })),
};
