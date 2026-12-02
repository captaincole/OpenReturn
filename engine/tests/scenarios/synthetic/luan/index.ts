/*
 * A made-up married couple in Nevada (README.md): a bartender with W-2 and
 * unreported tips and an event photography business, and a nurse with FLSA
 * overtime, born before 1961; two new car loans. Schedule 1-A Parts II to V
 * with MAGI over every threshold. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { luanDecisions } from "./decisions.js";
import { luanExpected } from "./expected.js";
import { LUAN_TAX_YEAR, LUAN_USER_ID, luanFacts } from "./facts.js";

const FORM_IDS = [
  "form-4137",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-1-a",
  "form-8995",
  "form-8959",
  "schedule-2",
  "form-1040",
];

export const luanScenario: Scenario = {
  name: "luan",
  description:
    "MFJ NV couple: qualified tips from a W-2, Form 4137 and a Schedule C business, FLSA overtime, two new car loans and a senior spouse, with MAGI over every threshold (Schedule 1-A Parts II to V, 1040 line 13b).",
  verification: "unverified",
  taxYear: LUAN_TAX_YEAR,
  userId: LUAN_USER_ID,
  facts: luanFacts,
  decisions: luanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: luanExpected(formId),
    goldenPdfPath: lockedGoldenPath("luan", formId),
  })),
};
