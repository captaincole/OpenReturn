/*
 * A made-up single filer in Nevada (README.md): Iraqi tax on wages, his own
 * boycott agreement and his controlled foreign corporation's, and no IC-DISC
 * stock. Schedule B (Form 5713) attributes taxes and income to the boycott
 * operations, and Schedule C takes its totals: Form 1116 line 12 and Schedule
 * 3 line 1. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { marillinDecisions } from "./decisions.js";
import { marillinExpected } from "./expected.js";
import { MARILLIN_TAX_YEAR, MARILLIN_USER_ID, marillinFacts } from "./facts.js";

const FORM_IDS = [
  "form-5713-schedule-b",
  "form-5713-schedule-c",
  "form-1116",
  "form-5713",
  "schedule-3",
  "form-1040",
];

export const marillinScenario: Scenario = {
  name: "marillin",
  description:
    "Single NV filer who agreed to a boycott clause: Schedule C (Form 5713) by specifically attributable taxes reduces Form 1116 line 12 and the foreign tax credit.",
  verification: "unverified",
  taxYear: MARILLIN_TAX_YEAR,
  userId: MARILLIN_USER_ID,
  facts: marillinFacts,
  decisions: marillinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: marillinExpected(formId),
    goldenPdfPath: lockedGoldenPath("marillin", formId),
  })),
};
