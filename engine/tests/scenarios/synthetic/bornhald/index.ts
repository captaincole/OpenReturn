/*
 * A made-up single filer in Washington (README.md): a W-2 from her own U.S.
 * company, and two foreign companies she controls. Two Forms 5471 and two
 * Schedules M: a Canadian company in Canadian dollars, translated at the IRS
 * 2025 yearly average, and a Hong Kong company whose books are in U.S.
 * dollars. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { bornhaldDecisions } from "./decisions.js";
import { bornhaldExpected } from "./expected.js";
import { BORNHALD_TAX_YEAR, BORNHALD_USER_ID, bornhaldFacts } from "./facts.js";

const FORM_IDS = ["form-5471-schedule-m", "form-5471", "form-1040"];

export const bornhaldScenario: Scenario = {
  name: "bornhald",
  description:
    "Single WA filer: a W-2 and two controlled foreign corporations (two Forms 5471 and two Schedules M; Canadian dollars at the IRS 2025 yearly average, and U.S. dollar books).",
  verification: "unverified",
  taxYear: BORNHALD_TAX_YEAR,
  userId: BORNHALD_USER_ID,
  facts: bornhaldFacts,
  decisions: bornhaldDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: bornhaldExpected(formId),
    goldenPdfPath: lockedGoldenPath("bornhald", formId),
  })),
};
