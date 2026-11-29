/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * runs a licensed cannabis retail store in Oakland. FTB 3820 figures the
 * High-Road Cannabis Tax Credit on her full-time staff's wages and benefits,
 * the store's safety costs and its training costs, with a 2024 carryover; a
 * second FTB 3820 takes a partnership's K-1 credit. Schedule P (540) Section
 * A2 line 6 limits the credit to the tax over TMT, and Schedule S takes an
 * Oregon credit. Schedule CA (540) lines 3 and 5 column C take the credit off
 * the deductions; FTB 4197 reports it. No answer key: the expected values are
 * hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { liahDecisions } from "./decisions.js";
import { liahExpected } from "./expected.js";
import { LIAH_TAX_YEAR, LIAH_USER_ID, liahFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8959",
  "form-8995-a",
  "form-1040",
  "schedule-ca",
  "schedule-s",
  "schedule-p",
  "form-3820",
  "form-540",
  "form-4197",
];

export const liahScenario: Scenario = {
  name: "liah",
  description:
    "Single Oakland cannabis retailer with the High-Road Cannabis Tax Credit: FTB 3820 with six Worksheet I rows, safety and training costs, a carryover and a K-1 credit on a second copy, limited by the tax over TMT in Schedule P (540) Section A2, Schedule CA (540) lines 3 and 5 column C, Schedule S, Form 540 lines 43 and 44, and FTB 4197.",
  taxYear: LIAH_TAX_YEAR,
  userId: LIAH_USER_ID,
  verification: "unverified",
  facts: liahFacts,
  decisions: liahDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: liahExpected(formId),
    goldenPdfPath: lockedGoldenPath("liah", formId),
  })),
};
