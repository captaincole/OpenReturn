/*
 * A made-up single filer in Texas (README.md): his own work, a foreign
 * corporation he controls and a partnership have boycott operations, and he
 * made a boycott agreement. He specifically attributes taxes and income, so
 * he files two Schedules B (Form 5713): the boycott of Israel and another
 * boycott. Federal only. The boycott income reaches Form 1040 (README.md).
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { mellarDecisions } from "./decisions.js";
import { mellarExpected } from "./expected.js";
import { MELLAR_TAX_YEAR, MELLAR_USER_ID, mellarFacts } from "./facts.js";

const FORM_IDS = [
  "form-5713-schedule-b",
  "form-5713-schedule-c",
  "form-5713",
  "form-1040",
  "schedule-1",
  "schedule-b",
];

export const mellarScenario: Scenario = {
  name: "mellar",
  description:
    "Single TX filer with boycott operations in two boycotts who specifically attributes taxes and income to each (Schedule B, Form 5713: two copies).",
  verification: "unverified",
  taxYear: MELLAR_TAX_YEAR,
  userId: MELLAR_USER_ID,
  facts: mellarFacts,
  decisions: mellarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: mellarExpected(formId),
    goldenPdfPath: lockedGoldenPath("mellar", formId),
  })),
};
