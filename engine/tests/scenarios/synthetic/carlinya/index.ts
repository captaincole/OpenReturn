/*
 * A made-up married couple in Washington (README.md), each with an HSA under
 * one family HDHP: two Forms 8889 with the family limit split 60/40, the
 * additional $1,000 on line 7 for each, a rollover and a part of the
 * distributions taxed with the age-65 exception, a qualified HSA funding
 * distribution, and Part III for the spouse who left the HDHP in December
 * (the last-month rule and the funding distribution's testing period).
 * Schedule 1 lines 8f and 13, Schedule 2 lines 17c and 17d. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { carlinyaDecisions } from "./decisions.js";
import { carlinyaExpected } from "./expected.js";
import { CARLINYA_TAX_YEAR, CARLINYA_USER_ID, carlinyaFacts } from "./facts.js";

const FORM_IDS = ["form-8889", "schedule-1", "schedule-2", "schedule-1-a", "form-1040"];

export const carlinyaScenario: Scenario = {
  name: "carlinya",
  description:
    "MFJ WA couple, two HSAs under one family HDHP: two Forms 8889 (60/40 family split, line 7 at 55, rollover, 20% tax with the age-65 exception, funding distribution, Part III for the last-month rule and the funding distribution), Schedule 1 lines 8f and 13, Schedule 2 lines 17c and 17d.",
  verification: "unverified",
  taxYear: CARLINYA_TAX_YEAR,
  userId: CARLINYA_USER_ID,
  facts: carlinyaFacts,
  decisions: carlinyaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: carlinyaExpected(formId),
    goldenPdfPath: lockedGoldenPath("carlinya", formId),
  })),
};
