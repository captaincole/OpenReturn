/*
 * A made-up single filer in Florida (README.md) whose packet carries the Form
 * 1118 and Schedule J (Form 1118) of the corporation she works for, as a test
 * fixture of the schedule's lines (a real individual attaches Form 1118 only
 * with a section 962 election): a U.S. loss shared among two categories with
 * income (line 5) that opens two overall domestic loss accounts, then the
 * recapture of an overall foreign loss and a balance recharacterized. Federal
 * only. Neither form sends anything to her Form 1040. UNVERIFIED: no answer
 * key; the expected values are engine output checked by hand, so a failure
 * means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { tigraineDecisions } from "./decisions.js";
import { tigraineExpected } from "./expected.js";
import { TIGRAINE_TAX_YEAR, TIGRAINE_USER_ID, tigraineFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-j", "form-1118", "form-1040"];

export const tigraineScenario: Scenario = {
  name: "tigraine",
  description:
    "Single FL filer who prepares her corporation's Form 1118 Schedule J: a U.S. loss shared among two categories with income opens two overall domestic loss accounts; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: TIGRAINE_TAX_YEAR,
  userId: TIGRAINE_USER_ID,
  facts: tigraineFacts,
  decisions: tigraineDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: tigraineExpected(formId),
    goldenPdfPath: lockedGoldenPath("tigraine", formId),
  })),
};
