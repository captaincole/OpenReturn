/*
 * A made-up single filer in Texas (README.md) who agreed to two boycotts and
 * figures the loss of tax benefits with the international boycott factor:
 * two Schedules A (Form 5713), the boycott of Israel with all fifteen rows and
 * a rebutted operation, and another boycott with one row. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { sylvaseDecisions } from "./decisions.js";
import { sylvaseExpected } from "./expected.js";
import { SYLVASE_TAX_YEAR, SYLVASE_USER_ID, sylvaseFacts } from "./facts.js";

const FORM_IDS = [
  "form-5713-schedule-a",
  "form-5713-schedule-c",
  "form-5713",
  "schedule-b",
  "schedule-2",
  "schedule-3",
  "form-8959",
  "form-8960",
  "form-1040",
];

export const sylvaseScenario: Scenario = {
  name: "sylvase",
  description:
    "Single TX filer who agreed to two international boycotts and figures the boycott factor on two Schedules A (Form 5713), one with all fifteen rows and a rebutted operation.",
  verification: "unverified",
  taxYear: SYLVASE_TAX_YEAR,
  userId: SYLVASE_USER_ID,
  facts: sylvaseFacts,
  decisions: sylvaseDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: sylvaseExpected(formId),
    goldenPdfPath: lockedGoldenPath("sylvase", formId),
  })),
};
