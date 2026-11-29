/*
 * A made-up single filer in Washington (README.md) who holds a tree farm as an
 * investment: a Form T with every part, an outright section 631(b) sale of
 * standing timber, and a section 194(b) reforestation deduction on Schedule 1
 * line 24d. Federal only. UNVERIFIED: no answer key; the expected values are
 * engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { fagerDecisions } from "./decisions.js";
import { fagerExpected } from "./expected.js";
import { FAGER_TAX_YEAR, FAGER_USER_ID, fagerFacts } from "./facts.js";

const FORM_IDS = ["form-t-timber", "schedule-1", "form-4797", "schedule-d", "form-1040"];

export const fagerScenario: Scenario = {
  name: "fager",
  description:
    "Single WA filer with a tree farm held for investment: Form T (Timber) with every part, a section 631(b) outright sale of standing timber on Form 4797, and the section 194(b) reforestation deduction on Schedule 1 line 24d.",
  verification: "unverified",
  taxYear: FAGER_TAX_YEAR,
  userId: FAGER_USER_ID,
  facts: fagerFacts,
  decisions: fagerDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: fagerExpected(formId),
    goldenPdfPath: lockedGoldenPath("fager", formId),
  })),
};
