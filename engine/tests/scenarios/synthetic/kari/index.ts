/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * gave land approved by the Wildlife Conservation Board, with a pass-through
 * credit and a 2024 carryover. FTB 3503 fills every line; the credit is more
 * than her tax, so line 8 carries the rest. She itemizes, so Schedule P (540)
 * Section B2 line 16 takes the credit, and Schedule CA (540) line 12 column B
 * takes the land's federal deduction back out. No answer key: the expected
 * values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { kariDecisions } from "./decisions.js";
import { kariExpected } from "./expected.js";
import { KARI_TAX_YEAR, KARI_USER_ID, kariFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "form-8283",
  "schedule-a",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3503",
  "form-540",
];

export const kariScenario: Scenario = {
  name: "kari",
  description:
    "Single Nevada City filer who gave WCB-approved land (FTB 3503 with a K-1 credit and a 2024 carryover, line 8 carries the rest): Schedule P (540) line 16, Form 540 line 43, and Schedule CA (540) line 12 column B taking out the land's federal deduction, which the credit reduced.",
  taxYear: KARI_TAX_YEAR,
  userId: KARI_USER_ID,
  verification: "unverified",
  facts: kariFacts,
  decisions: kariDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: kariExpected(formId),
    goldenPdfPath: lockedGoldenPath("kari", formId),
  })),
};
