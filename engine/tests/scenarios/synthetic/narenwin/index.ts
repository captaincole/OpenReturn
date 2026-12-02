/*
 * A made-up single filer in Washington (README.md): Schedule 1's rarer lines
 * on one return. A taxable 2024 state refund (line 1), an unemployment
 * repayment (line 7), other income on lines 8j to 8v, and lines 24b, 24c,
 * 24g and 24k. Federal only. UNVERIFIED: no answer key; the expected values
 * are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { narenwinDecisions } from "./decisions.js";
import { narenwinExpected } from "./expected.js";
import { NARENWIN_TAX_YEAR, NARENWIN_USER_ID, narenwinFacts } from "./facts.js";

const FORM_IDS = ["schedule-1", "form-1040"];

export const narenwinScenario: Scenario = {
  name: "narenwin",
  description:
    "Single WA filer: a taxable 2024 Oregon refund, an unemployment repayment, a hobby, a camper rental, Paralympic prize money, scholarship, Medicaid waiver (W-2 box 12 code II), deferred-comp pension and inmate wages on W-2s, staking, a chaplain's 403(b) and a final trust K-1 box 11 code A (Schedule 1 lines 1, 7, 8j–8v but 8q, 24b, 24c, 24g, 24k).",
  verification: "unverified",
  taxYear: NARENWIN_TAX_YEAR,
  userId: NARENWIN_USER_ID,
  facts: narenwinFacts,
  decisions: narenwinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: narenwinExpected(formId),
    goldenPdfPath: lockedGoldenPath("narenwin", formId),
  })),
};
