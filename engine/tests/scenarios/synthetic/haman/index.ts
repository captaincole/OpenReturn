/*
 * A made-up single filer in Washington (README.md): he and four of his
 * siblings each paid over 10% of their mother's support, no one over half,
 * and the four signed statements so that he claims her. Form 2120 with all
 * four rows, the credit for other dependents on Schedule 8812. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { hamanDecisions } from "./decisions.js";
import { hamanExpected } from "./expected.js";
import { HAMAN_TAX_YEAR, HAMAN_USER_ID, hamanFacts } from "./facts.js";

const FORM_IDS = ["form-2120", "schedule-8812", "form-1040"];

export const hamanScenario: Scenario = {
  name: "haman",
  description:
    "Single WA filer claims his mother under a multiple support agreement: four siblings over 10% each sign (Form 2120, four rows), a fifth at 5% is not listed; credit for other dependents.",
  verification: "unverified",
  taxYear: HAMAN_TAX_YEAR,
  userId: HAMAN_USER_ID,
  facts: hamanFacts,
  decisions: hamanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: hamanExpected(formId),
    goldenPdfPath: lockedGoldenPath("haman", formId),
  })),
};
