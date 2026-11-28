/*
 * A made-up single filer in Nevada (README.md): a Schedule C print shop that
 * paid family and medical leave under a written policy, and a Schedule K-1
 * (Form 1065) with a paid leave credit (box 15 code BB). Form 8994 lines A to
 * 3, the wage deduction it lowers (Schedule C line 26), Form 3800 Part III
 * line 4j and Schedule 3 line 6a. Federal only. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { davDecisions } from "./decisions.js";
import { davExpected } from "./expected.js";
import { DAV_TAX_YEAR, DAV_USER_ID, davFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8994",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const davScenario: Scenario = {
  name: "dav",
  description:
    "Single NV filer: a Schedule C print shop that paid family and medical leave, and a K-1 code BB credit; Form 8994 lines A to 3, Schedule C line 26 less the credit, Form 3800 line 4j, Schedule 3 line 6a.",
  verification: "unverified",
  taxYear: DAV_TAX_YEAR,
  userId: DAV_USER_ID,
  facts: davFacts,
  decisions: davDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: davExpected(formId),
    goldenPdfPath: lockedGoldenPath("dav", formId),
  })),
};
