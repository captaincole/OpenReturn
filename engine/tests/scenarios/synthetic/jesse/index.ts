/*
 * A made-up single filer in Florida (README.md): Japanese tax on the wages of
 * an Osaka assignment (general category), more than the credit's limit, and a
 * foreign tax carryover by year from her 2024 Schedule B (Form 1116). One Form
 * 1116 and one Schedule B: the 10th-year carryover expires, this year's excess
 * is carried forward (2024 had excess foreign taxes, so none goes back to it),
 * and line 2a takes off the carryback found larger than last year's estimate.
 * Federal only. UNVERIFIED:
 * no answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jesseDecisions } from "./decisions.js";
import { jesseExpected } from "./expected.js";
import { JESSE_TAX_YEAR, JESSE_USER_ID, jesseFacts } from "./facts.js";

const FORM_IDS = ["form-1116-schedule-b", "form-1116", "schedule-3", "form-1040"];

export const jesseScenario: Scenario = {
  name: "jesse",
  description:
    "Single FL filer with general foreign tax over the limit and a carryover by year: Schedule B (Form 1116) expires the 10th-year carryover, takes the line 2a carryback adjustment, and carries this year's excess forward, none back to a 2024 that had excess foreign taxes.",
  verification: "unverified",
  taxYear: JESSE_TAX_YEAR,
  userId: JESSE_USER_ID,
  facts: jesseFacts,
  decisions: jesseDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jesseExpected(formId),
    goldenPdfPath: lockedGoldenPath("jesse", formId),
  })),
};
