/*
 * Made-up taxpayer (README.md): a single full-year California resident whose
 * steel fabrication shop has a site in the former Calexico Manufacturing
 * Enhancement Area. FTB 3808 apportions three quarters of the shop's
 * California income to the former MEA, limits his hiring credit carryover to
 * the tax on it, and Schedule P (540) Section A2 limits it to the tax over
 * TMT. Form 540 line 43 takes the MEA credit and line 44 the New Mexico
 * credit. No answer key: the expected values are hand-checked, locked engine
 * output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jaridDecisions } from "./decisions.js";
import { jaridExpected } from "./expected.js";
import { JARID_TAX_YEAR, JARID_USER_ID, jaridFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "schedule-s",
  "form-3808",
  "form-540",
];

export const jaridScenario: Scenario = {
  name: "jarid",
  description:
    "Single Calexico steel fabricator with an MEA hiring credit carryover: FTB 3808 Worksheet I and Schedule Z, Schedule P (540) Section A2 line 6, Form 540 line 43 with the New Mexico credit on line 44.",
  taxYear: JARID_TAX_YEAR,
  userId: JARID_USER_ID,
  verification: "unverified",
  facts: jaridFacts,
  decisions: jaridDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jaridExpected(formId),
    goldenPdfPath: lockedGoldenPath("jarid", formId),
  })),
};
