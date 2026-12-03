/*
 * A made-up single filer in Texas (README.md) whose packet carries the Form
 * 1118 of the corporation he works for, as a test fixture of the form's lines
 * (a real individual attaches it only with a section 962 election): two
 * separate categories (general and section 951A) and Schedule H. Federal
 * only. Form 1118 sends nothing to his Form 1040. UNVERIFIED: no answer key; the expected values are engine output
 * checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { moridinDecisions } from "./decisions.js";
import { moridinExpected } from "./expected.js";
import { MORIDIN_TAX_YEAR, MORIDIN_USER_ID, moridinFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-k", "form-1118", "form-1040"];

export const moridinScenario: Scenario = {
  name: "moridin",
  description:
    "Single TX filer who prepares his corporation's Form 1118: the general and section 951A categories with Schedules A to H; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: MORIDIN_TAX_YEAR,
  userId: MORIDIN_USER_ID,
  facts: moridinFacts,
  decisions: moridinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: moridinExpected(formId),
    goldenPdfPath: lockedGoldenPath("moridin", formId),
  })),
};
