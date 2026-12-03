/*
 * A made-up single filer in Texas (README.md) whose packet carries the Form
 * 1118 and the two Schedules I of the corporation he works for, as a test
 * fixture of the schedule's lines (a real individual attaches Form 1118 only
 * with a section 962 election). Federal only. Schedule I sends nothing to his
 * Form 1040. UNVERIFIED: no answer key; the expected values are engine output
 * checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { timolanDecisions } from "./decisions.js";
import { timolanExpected } from "./expected.js";
import { TIMOLAN_TAX_YEAR, TIMOLAN_USER_ID, timolanFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-i", "form-1118", "form-1040"];

export const timolanScenario: Scenario = {
  name: "timolan",
  description:
    "Single TX filer who prepares his corporation's Schedules I (Form 1118): the reduction of foreign oil and gas taxes in the general category, and a carryover used in the foreign branch category; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: TIMOLAN_TAX_YEAR,
  userId: TIMOLAN_USER_ID,
  facts: timolanFacts,
  decisions: timolanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: timolanExpected(formId),
    goldenPdfPath: lockedGoldenPath("timolan", formId),
  })),
};
