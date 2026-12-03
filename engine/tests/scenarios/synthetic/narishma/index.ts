/*
 * A made-up single filer in Nevada (README.md) whose packet carries the Form
 * 1118 and Schedule J (Form 1118) of the corporation he works for, as a test
 * fixture of the schedule's lines (a real individual attaches Form 1118 only
 * with a section 962 election): a passive loss larger than the foreign branch
 * income, so the rest reduces U.S. income (line 4) and opens an overall
 * foreign loss, and the recapture of an overall domestic loss. Federal only.
 * Neither form sends anything to his Form 1040. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { narishmaDecisions } from "./decisions.js";
import { narishmaExpected } from "./expected.js";
import { NARISHMA_TAX_YEAR, NARISHMA_USER_ID, narishmaFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-j", "form-1118", "form-1040"];

export const narishmaScenario: Scenario = {
  name: "narishma",
  description:
    "Single NV filer who prepares his corporation's Form 1118 Schedule J: a passive loss larger than the branch income reduces U.S. income and opens an overall foreign loss; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: NARISHMA_TAX_YEAR,
  userId: NARISHMA_USER_ID,
  facts: narishmaFacts,
  decisions: narishmaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: narishmaExpected(formId),
    goldenPdfPath: lockedGoldenPath("narishma", formId),
  })),
};
