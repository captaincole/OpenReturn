/*
 * A made-up single filer in Texas (README.md) whose packet carries the Form
 * 1118 and Schedule J (Form 1118) of the corporation she works for, as a test
 * fixture of the schedule's lines (a real individual attaches Form 1118 only
 * with a section 962 election): five separate categories, a foreign branch
 * loss, the recapture of overall foreign and overall domestic losses, and the
 * recharacterization of income from last year's balances. Federal only.
 * Neither form sends anything to her Form 1040. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { mandelainDecisions } from "./decisions.js";
import { mandelainExpected } from "./expected.js";
import { MANDELAIN_TAX_YEAR, MANDELAIN_USER_ID, mandelainFacts } from "./facts.js";

const FORM_IDS = ["form-1118-schedule-j", "form-1118", "form-1040"];

export const mandelainScenario: Scenario = {
  name: "mandelain",
  description:
    "Single TX filer who prepares her corporation's Form 1118 Schedule J: five categories, a branch loss, recapture of foreign and domestic losses and recharacterized income; Form 1040 line 16 adds the section 962 tax, $0 here (box 3 “962 0”).",
  verification: "unverified",
  taxYear: MANDELAIN_TAX_YEAR,
  userId: MANDELAIN_USER_ID,
  facts: mandelainFacts,
  decisions: mandelainDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: mandelainExpected(formId),
    goldenPdfPath: lockedGoldenPath("mandelain", formId),
  })),
};
