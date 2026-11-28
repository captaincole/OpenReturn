/*
 * Made-up taxpayer (README.md): a single full-year California resident whose
 * music studio made its storefront accessible. FTB 3548 adds her own credit,
 * a partnership's pass-through credit and a 2024 carryover; Schedule P (540)
 * Section A2 lets the small tax use only part of it, and line 10 carries the
 * rest. Form 540 line 43 takes the credit, and Schedule CA (540) line 3
 * column C takes it off the deduction. No answer key: the expected values are
 * hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { leyaDecisions } from "./decisions.js";
import { leyaExpected } from "./expected.js";
import { LEYA_TAX_YEAR, LEYA_USER_ID, leyaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8826",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "form-6251",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3548",
  "form-540",
];

export const leyaScenario: Scenario = {
  name: "leya",
  description:
    "Single Eureka music teacher with the California disabled access credit (own expenditures, a K-1 credit, a 2024 carryover): FTB 3548 lines 1 to 10, line 9a limited by the tax in Schedule P (540) Section A2, Form 540 line 43, Schedule CA line 3 columns B and C.",
  taxYear: LEYA_TAX_YEAR,
  userId: LEYA_USER_ID,
  verification: "unverified",
  facts: leyaFacts,
  decisions: leyaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: leyaExpected(formId),
    goldenPdfPath: lockedGoldenPath("leya", formId),
  })),
};
