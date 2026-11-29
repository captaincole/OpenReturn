/*
 * A made-up single filer in Washington (README.md): a survey equipment
 * leasing and engineering firm (Schedule C) and a software royalty (Schedule
 * E), each with receipts from foreign contracts signed before 2005. Two Forms
 * 8873: the firm's takes the 15% of foreign trade income method with a line 50
 * reduction, the royalty's the foreign sale and leasing income method. Each
 * line 52 goes on its schedule's "Other" expense line. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { ordeithDecisions } from "./decisions.js";
import { ordeithExpected } from "./expected.js";
import { ORDEITH_TAX_YEAR, ORDEITH_USER_ID, ordeithFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8873",
  "schedule-c",
  "schedule-e",
  "schedule-se",
  "form-8995",
  "schedule-1",
  "schedule-2",
  "form-1040",
];

export const ordeithScenario: Scenario = {
  name: "ordeith",
  description:
    "Single WA filer: two Forms 8873 (pre-2005 foreign contracts), the 15% of foreign trade income method with a boycott and bribe reduction (lines 46–51) and the foreign sale and leasing income method; line 52 to Schedule C Part V and Schedule E line 19.",
  verification: "unverified",
  taxYear: ORDEITH_TAX_YEAR,
  userId: ORDEITH_USER_ID,
  facts: ordeithFacts,
  decisions: ordeithDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: ordeithExpected(formId),
    goldenPdfPath: lockedGoldenPath("ordeith", formId),
  })),
};
