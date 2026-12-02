/*
 * A made-up taxpayer (README.md): a single part-year resident who moved from
 * Sacramento to Reno, Nevada on August 1, 2025, after she exercised incentive
 * stock options in March. Her design practice and her partnerships have
 * receipts over $1,000,000, so she is not a qualified taxpayer; she states
 * her minimum tax adjustments and their California parts, a joint custody
 * head of household credit and the renter's credit. Schedule P (540NR):
 * Part II lines 28 to 45 and 29b to 29r, and Section B1 lines 12 and 15;
 * Form 540NR lines 55 and 61.
 * UNVERIFIED: no answer key; the expected values are engine output checked
 * by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { mayamDecisions } from "./decisions.js";
import { mayamExpected } from "./expected.js";
import { MAYAM_TAX_YEAR, MAYAM_USER_ID, mayamFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-b",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "form-6251",
  "schedule-2",
  "form-1040",
  "schedule-ca-540nr",
  "form-540nr",
  "schedule-p-540nr",
];

export const mayamScenario: Scenario = {
  name: "mayam",
  description:
    "Single part-year resident with an ISO exercise, a small business, partnership interests and stated minimum tax adjustments: Schedule P (540NR) lines 28 to 45 and 29b to 29r, Section B1 lines 12 and 15, and Form 540NR lines 55 and 61.",
  taxYear: MAYAM_TAX_YEAR,
  userId: MAYAM_USER_ID,
  verification: "unverified",
  facts: mayamFacts,
  decisions: mayamDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: mayamExpected(formId),
    goldenPdfPath: lockedGoldenPath("mayam", formId),
  })),
};
