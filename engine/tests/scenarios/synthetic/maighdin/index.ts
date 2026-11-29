/*
 * A made-up single partner in Nevada (README.md): a W-2 and three Forms 8986
 * after BBA audits. Schedule A (Form 8978) lists every adjustment on two
 * schedules, because line 1 has twelve lines. Form 8978 reads the
 * schedules' totals, and the reporting
 * year tax goes on Form 1040 line 16, box 3. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { maighdinDecisions } from "./decisions.js";
import { maighdinExpected } from "./expected.js";
import { MAIGHDIN_TAX_YEAR, MAIGHDIN_USER_ID, maighdinFacts } from "./facts.js";

const FORM_IDS = ["form-8978-schedule-a", "form-8978", "form-1040"];

export const maighdinScenario: Scenario = {
  name: "maighdin",
  description:
    "Single NV partner: a W-2 and three audit Forms 8986 (Schedule A (Form 8978) in two copies, every part full on the first, the tracking number fallbacks; Form 8978 with four columns; Form 1040 line 16 box 3).",
  verification: "unverified",
  taxYear: MAIGHDIN_TAX_YEAR,
  userId: MAIGHDIN_USER_ID,
  facts: maighdinFacts,
  decisions: maighdinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: maighdinExpected(formId),
    goldenPdfPath: lockedGoldenPath("maighdin", formId),
  })),
};
