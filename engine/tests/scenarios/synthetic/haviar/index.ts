/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * dries and packs fruit and salsa for growers and gives processed surplus to
 * a food bank. FTB 3814 Part I lists three donations; Schedule P (540)
 * Section A2 line 6 uses the whole credit. Schedule CA (540) line 3 column C
 * takes the credit off the Schedule C costs, and Form 540 line 43 takes the
 * credit. Idaho taxed her Twin Falls drying line: Schedule S line 2 is Form
 * 540 line 35 less the FTB 3814 credit, and line 44 takes the other state tax
 * credit. No answer key: the expected values are hand-checked, locked engine
 * output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { haviarDecisions } from "./decisions.js";
import { haviarExpected } from "./expected.js";
import { HAVIAR_TAX_YEAR, HAVIAR_USER_ID, haviarFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "schedule-s",
  "schedule-p",
  "form-3814",
  "form-540",
];

export const haviarScenario: Scenario = {
  name: "haviar",
  description:
    "Single Merced fruit and salsa processor with the new donated fresh fruits or vegetables credit used in full: FTB 3814 in Schedule P (540) Section A2, Schedule CA (540) line 3 column C, Form 540 line 43, and Schedule S line 2 net of the credit (Idaho tax on a drying line).",
  taxYear: HAVIAR_TAX_YEAR,
  userId: HAVIAR_USER_ID,
  verification: "unverified",
  facts: haviarFacts,
  decisions: haviarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: haviarExpected(formId),
    goldenPdfPath: lockedGoldenPath("haviar", formId),
  })),
};
