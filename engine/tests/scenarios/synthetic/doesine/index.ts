/*
 * A made-up single filer in Washington (README.md): a pharmacist with a
 * photography studio and two electric vehicle chargers, one Schedule A (Form
 * 8911) each. The home charger has a business part (6%, no PWA) and a
 * personal part at the $1,000 limit; the studio charger is all business, with
 * construction begun before January 29, 2023 (30%). Form 8911 totals the
 * schedules: line 1 to Form 3800 line 1s and Schedule 3 line 6a, line 10 to
 * Schedule 3 line 6j. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine
 * changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { doesineDecisions } from "./decisions.js";
import { doesineExpected } from "./expected.js";
import { DOESINE_TAX_YEAR, DOESINE_USER_ID, doesineFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-8911-schedule-a",
  "form-8911",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "form-6251",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const doesineScenario: Scenario = {
  name: "doesine",
  description:
    "Single WA pharmacist and photographer with two EV chargers: one Schedule A (Form 8911) each (business and personal parts, 6% and 30% rates), Form 8911 lines 1 and 10, Form 3800 line 1s, Schedule 3 lines 6a and 6j.",
  verification: "unverified",
  taxYear: DOESINE_TAX_YEAR,
  userId: DOESINE_USER_ID,
  facts: doesineFacts,
  decisions: doesineDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: doesineExpected(formId),
    goldenPdfPath: lockedGoldenPath("doesine", formId),
  })),
};
