/*
 * A made-up single filer in Texas (README.md): a direct air capture facility
 * owned through a single-member LLC (Schedule C), with all three
 * sequestration paths, the increased amount, a tax-exempt bond reduction and
 * a section 6418 transfer; two section 45Q(f)(3)(B) elections she makes; and
 * the saline storage site she owns and operates. Form 8933 and its Schedules
 * A, B and E, the facility's yearly Form 7220, and Form 3800 Part III line
 * 1x. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { taleneDecisions } from "./decisions.js";
import { taleneExpected } from "./expected.js";
import { TALENE_TAX_YEAR, TALENE_USER_ID, taleneFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-7220",
  "form-8933",
  "form-8933-schedule-a",
  "form-8933-schedule-b",
  "form-8933-schedule-e",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995-a",
  "form-8959",
  "form-6251",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const taleneScenario: Scenario = {
  name: "talene",
  description:
    "Single TX reservoir engineer whose LLC owns a direct air capture facility with all three 45Q paths, the 5x amount, a bond reduction, a transfer and two 45Q(f)(3)(B) elections, and owns and operates its saline storage site: Form 8933 with Schedules A, B and E, Form 7220 (Part II), Form 3800 line 1x.",
  verification: "unverified",
  taxYear: TALENE_TAX_YEAR,
  userId: TALENE_USER_ID,
  facts: taleneFacts,
  decisions: taleneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: taleneExpected(formId),
    goldenPdfPath: lockedGoldenPath("talene", formId),
  })),
};
