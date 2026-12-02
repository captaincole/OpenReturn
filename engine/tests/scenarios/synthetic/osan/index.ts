/*
 * A made-up single filer in Texas (README.md): a pottery studio that makes
 * and sells its goods. Schedule C Part III (cost of goods sold, lines 33 to
 * 42) and line 4, line F "Other" with its name, line J, Part IV and Part V,
 * and the net profit on Schedule 1 line 3, Schedule SE and Form 8995. Federal
 * only. UNVERIFIED: no answer key; the expected values are engine output
 * checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { osanDecisions } from "./decisions.js";
import { osanExpected } from "./expected.js";
import { OSAN_TAX_YEAR, OSAN_USER_ID, osanFacts } from "./facts.js";

const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
];

export const osanScenario: Scenario = {
  name: "osan",
  description:
    "Single TX potter who makes and sells stoneware: Schedule C Part III (cost of goods sold) and line 4, line F 'Other' (hybrid), line J, Part IV and Part V; the net profit on Schedule 1 line 3, Schedule SE and Form 8995.",
  verification: "unverified",
  taxYear: OSAN_TAX_YEAR,
  userId: OSAN_USER_ID,
  facts: osanFacts,
  decisions: osanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: osanExpected(formId),
    goldenPdfPath: lockedGoldenPath("osan", formId),
  })),
};
