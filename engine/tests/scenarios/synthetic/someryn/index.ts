/*
 * A made-up single filer in Texas (README.md) whose packet carries the Form
 * 1118 Schedule L of the corporation she works for, as a test fixture of the
 * schedule's lines (a real individual attaches Form 1118 only with a section
 * 962 election): 2025 changes to the corporation's 2023 and 2024 foreign
 * taxes, all five parts. Federal only. Schedule L sends nothing to her Form
 * 1040. UNVERIFIED: no answer key; the expected values are engine output
 * checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { somerynDecisions } from "./decisions.js";
import { somerynExpected } from "./expected.js";
import { SOMERYN_TAX_YEAR, SOMERYN_USER_ID, somerynFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-l", "form-1118", "form-1040"];

export const somerynScenario: Scenario = {
  name: "someryn",
  description:
    "Single TX filer who prepares her corporation's Schedule L (Form 1118): redeterminations of 2023 and 2024 foreign taxes, Parts I–V; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: SOMERYN_TAX_YEAR,
  userId: SOMERYN_USER_ID,
  facts: somerynFacts,
  decisions: somerynDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: somerynExpected(formId),
    goldenPdfPath: lockedGoldenPath("someryn", formId),
  })),
};
