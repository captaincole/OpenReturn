/*
 * A made-up taxpayer (README.md): single, a full-year California resident
 * with a W-2 and a licensed cannabis event business that the DCC approved
 * for its equity fee waiver. FTB 3821 prints two forms: his own $10,000
 * credit with a 2024 carryover, and a partnership's pass-through credit.
 * Schedule P (540) Section A2 lets the tax over TMT use part of them; Form
 * 540 line 43 takes the credit, and FTB 4197's CBIS row reports it. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { rolanDecisions } from "./decisions.js";
import { rolanExpected } from "./expected.js";
import { ROLAN_TAX_YEAR, ROLAN_USER_ID, rolanFacts } from "./facts.js";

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
  "form-3821",
  "form-540",
  "form-4197",
];

export const rolanScenario: Scenario = {
  name: "rolan",
  description:
    "Single Oakland filer with a W-2 and a cannabis event business approved for the DCC equity fee waiver: FTB 3821 (own credit and carryover, one K-1 credit), Schedule P (540) Section A2 line 6 limited by TMT, Form 540 line 43, FTB 4197 CBIS columns (c) and (d).",
  taxYear: ROLAN_TAX_YEAR,
  userId: ROLAN_USER_ID,
  verification: "unverified",
  facts: rolanFacts,
  decisions: rolanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: rolanExpected(formId),
    goldenPdfPath: lockedGoldenPath("rolan", formId),
  })),
};
