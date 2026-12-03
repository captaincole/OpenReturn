/*
 * A made-up single filer in Washington (README.md) whose packet carries the
 * Form 1118 and Schedules K of the corporation she works for, as a test
 * fixture of the forms' lines (a real individual attaches Form 1118 only with
 * a section 962 election): three separate categories, one Schedule K each.
 * Federal only. Neither form sends anything to her Form 1040. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { sevannaDecisions } from "./decisions.js";
import { sevannaExpected } from "./expected.js";
import { SEVANNA_TAX_YEAR, SEVANNA_USER_ID, sevannaFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-k", "form-1118", "form-1040"];

export const sevannaScenario: Scenario = {
  name: "sevanna",
  description:
    "Single WA filer who prepares her corporation's Form 1118 with three Schedules K: a carryover used, one carried back and one expired; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: SEVANNA_TAX_YEAR,
  userId: SEVANNA_USER_ID,
  facts: sevannaFacts,
  decisions: sevannaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: sevannaExpected(formId),
    goldenPdfPath: lockedGoldenPath("sevanna", formId),
  })),
};
