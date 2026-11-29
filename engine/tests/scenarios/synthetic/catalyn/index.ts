/*
 * A made-up single owner in Nevada (README.md) of a Canadian design studio
 * that is a foreign disregarded entity: Form 8858 and Schedule M (Form 8858)
 * with the studio's dealings with her U.S. company in column (c), translated
 * at the IRS 2025 average rate, and the studio's income on Schedule C from its
 * own facts. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { catalynDecisions } from "./decisions.js";
import { catalynExpected } from "./expected.js";
import { CATALYN_TAX_YEAR, CATALYN_USER_ID, catalynFacts } from "./facts.js";

const FORM_IDS = [
  "form-8858-schedule-m",
  "form-8858",
  "schedule-c",
  "schedule-se",
  "schedule-b",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
];

export const catalynScenario: Scenario = {
  name: "catalyn",
  description:
    "Single NV owner of a Canadian ULC that is a foreign disregarded entity (CAD): Schedule M (Form 8858) with the studio's transactions with her Nevada corporation, each amount translated at the IRS 2025 average rate; lines 10 and 19 add the column.",
  verification: "unverified",
  taxYear: CATALYN_TAX_YEAR,
  userId: CATALYN_USER_ID,
  facts: catalynFacts,
  decisions: catalynDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: catalynExpected(formId),
    goldenPdfPath: lockedGoldenPath("catalyn", formId),
  })),
};
