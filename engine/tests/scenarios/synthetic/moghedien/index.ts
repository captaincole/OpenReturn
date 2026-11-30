/*
 * A made-up single filer in Washington (README.md): a W-2 and two foreign
 * companies she owns in full. Two Forms 5471 (Categories 4 and 5a) and two
 * Schedules I-1: a Singapore company with tested income, and an English
 * company with a tested loss. Her pro rata shares (100%) on Schedule A (Form
 * 8992) give the GILTI inclusion on Schedule 1 line 8o. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { moghedienDecisions } from "./decisions.js";
import { moghedienExpected } from "./expected.js";
import { MOGHEDIEN_TAX_YEAR, MOGHEDIEN_USER_ID, moghedienFacts } from "./facts.js";

const FORM_IDS = [
  "form-5471-schedule-i-1",
  "form-5471",
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
];

export const moghedienScenario: Scenario = {
  name: "moghedien",
  description:
    "Single WA filer: a W-2 and two wholly owned CFCs (two Forms 5471 and two Schedules I-1: Singapore tested income, UK tested loss; subpart F income on Schedule 1 line 8n; Schedule A (Form 8992) and Form 8992 put the GILTI inclusion on line 8o).",
  verification: "unverified",
  taxYear: MOGHEDIEN_TAX_YEAR,
  userId: MOGHEDIEN_USER_ID,
  facts: moghedienFacts,
  decisions: moghedienDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: moghedienExpected(formId),
    goldenPdfPath: lockedGoldenPath("moghedien", formId),
  })),
};
