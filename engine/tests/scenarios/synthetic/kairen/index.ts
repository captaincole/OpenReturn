/*
 * A made-up taxpayer (README.md): single, 67, a full-year California resident
 * who rents in Sacramento, with a part-time W-2, a small bookkeeping business,
 * a California NOL carryover, two repealed solar credit carryovers and stated
 * AMT adjustments. Schedule P (540) fills Part I from the stated adjustments,
 * the AMTI exclusion and the AMT NOL deduction; Part III takes the senior head
 * of household and renter's credits in Section B1, the solar credits in
 * Section B2, and the solar carryovers left after Section B2 in Section C.
 * Form 540 lines 43, 44, 46 and 61 take the results. No answer key: the
 * expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { kairenDecisions } from "./decisions.js";
import { kairenExpected } from "./expected.js";
import { KAIREN_TAX_YEAR, KAIREN_USER_ID, kairenFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-1-a",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "form-3805v",
  "schedule-p",
  "form-3540",
  "form-540",
];

export const kairenScenario: Scenario = {
  name: "kairen",
  description:
    "Single Sacramento renter, 67, with a W-2, a small business, a California NOL and stated AMT adjustments: Schedule P (540) Part I lines 6 to 20 from stated answers, Part III Section B1 (senior head of household, renter's credit), Section B2 and Section C (solar credit carryovers from FTB 3540), Form 540 lines 43, 44, 46 and 61.",
  taxYear: KAIREN_TAX_YEAR,
  userId: KAIREN_USER_ID,
  verification: "unverified",
  facts: kairenFacts,
  decisions: kairenDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: kairenExpected(formId),
    goldenPdfPath: lockedGoldenPath("kairen", formId),
  })),
};
