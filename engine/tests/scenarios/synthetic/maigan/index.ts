/*
 * A made-up head of household in Texas (README.md): a W-2, two children, a
 * college student's Form 1098-T and an earlier EIC denial. A paid preparer claims
 * the EIC, the child tax credits, the AOTC and head of household filing
 * status, so Form 8867 files with every part. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { maiganDecisions } from "./decisions.js";
import { maiganExpected } from "./expected.js";
import { MAIGAN_TAX_YEAR, MAIGAN_USER_ID, maiganFacts } from "./facts.js";

const FORM_IDS = [
  "form-8867",
  "form-8862",
  "schedule-eic",
  "schedule-8812",
  "form-8863",
  "schedule-3",
  "form-1040",
];

export const maiganScenario: Scenario = {
  name: "maigan",
  description:
    "HOH TX filer, one W-2, two children, an earlier EIC denial; a paid preparer's Form 8867 for the EIC, the CTC/ACTC/ODC, the AOTC and HOH (every part), with Form 8862, Schedule EIC, Schedule 8812, Form 8863 and Form 1040.",
  verification: "unverified",
  taxYear: MAIGAN_TAX_YEAR,
  userId: MAIGAN_USER_ID,
  facts: maiganFacts,
  decisions: maiganDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: maiganExpected(formId),
    goldenPdfPath: lockedGoldenPath("maigan", formId),
  })),
};
