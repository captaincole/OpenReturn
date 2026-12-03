/*
 * A made-up single filer in Texas (README.md): Canadian bond interest
 * (passive category) and German tax on the wages of a Stuttgart assignment
 * (general category), each with a foreign tax carryover by year from her 2024
 * Schedules B (Form 1116). Two Forms 1116 and two Schedules B: the passive one
 * uses its carryover, oldest year first, after the adjustments on lines 2a to
 * 2c; the general one has excess foreign taxes, so its 10th-year carryover
 * expires and this year's excess is carried forward (nothing goes back: the
 * older carryovers used up 2024's excess limitation). Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { ilyenaDecisions } from "./decisions.js";
import { ilyenaExpected } from "./expected.js";
import { ILYENA_TAX_YEAR, ILYENA_USER_ID, ilyenaFacts } from "./facts.js";

const FORM_IDS = [
  "form-1116-schedule-b",
  "form-1116",
  "schedule-3",
  "schedule-b",
  "form-1040",
  "schedule-2",
  "form-6251",
];

export const ilyenaScenario: Scenario = {
  name: "ilyena",
  description:
    "Single TX filer with passive and general foreign tax carryovers by year: two Schedules B (Form 1116) that feed Form 1116 line 10, use the passive carryover oldest year first, expire the general 10th-year carryover and carry this year's general excess forward.",
  verification: "unverified",
  taxYear: ILYENA_TAX_YEAR,
  userId: ILYENA_USER_ID,
  facts: ilyenaFacts,
  decisions: ilyenaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: ilyenaExpected(formId),
    goldenPdfPath: lockedGoldenPath("ilyena", formId),
  })),
};
