/*
 * A made-up single filer in Wyoming (README.md): an EOR project he owns and
 * operates through a single-member LLC (Schedule C), a supplier's section
 * 45Q(f)(3)(B) election that allows him its credit, a leak that recaptures an
 * earlier credit, and a Schedule K-1 (Form 1065) with box 15 code AW. Form
 * 8933 (the claimant copy and the K-1 copy) with its Schedules A, C, D and E,
 * Form 4255 line 2a and Form 3800 Part III line 1x. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { nataelDecisions } from "./decisions.js";
import { nataelExpected } from "./expected.js";
import { NATAEL_TAX_YEAR, NATAEL_USER_ID, nataelFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-8933",
  "form-8933-schedule-a",
  "form-8933-schedule-c",
  "form-8933-schedule-d",
  "form-8933-schedule-e",
  "form-4255",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995-a",
  "form-8959",
  "form-6251",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const nataelScenario: Scenario = {
  name: "natael",
  description:
    "Single WY oil producer who owns and operates an EOR project, claims a supplier's elected 45Q credit, recaptures an earlier credit after a leak and holds a K-1 with code AW: Form 8933 claimant and K-1 copies with Schedules A, C, D and E, Form 4255 line 2a, Form 3800 line 1x.",
  verification: "unverified",
  taxYear: NATAEL_TAX_YEAR,
  userId: NATAEL_USER_ID,
  facts: nataelFacts,
  decisions: nataelDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: nataelExpected(formId),
    goldenPdfPath: lockedGoldenPath("natael", formId),
  })),
};
