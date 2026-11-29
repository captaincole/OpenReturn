/*
 * Made-up taxpayer (README.md): a single Fresno valve manufacturer with two
 * California Competes Tax Credit agreements, an S corporation's K-1 credit,
 * three carryover rows and a recapture (FTB 3531), next to a prison inmate
 * labor credit: Schedule P (540) Section B2 line 16 takes code 233 with the
 * tax the Section A1 credit leaves, Form 540 lines 43, 44 and 63. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { balwerDecisions } from "./decisions.js";
import { balwerExpected } from "./expected.js";
import { BALWER_TAX_YEAR, BALWER_USER_ID, balwerFacts } from "./facts.js";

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
  "schedule-p",
  "form-3507",
  "form-3531",
  "form-540",
];

export const balwerScenario: Scenario = {
  name: "balwer",
  description:
    "Single Fresno valve manufacturer with two California Competes Tax Credit agreements, a K-1 credit, carryovers from 2019 to 2023 and a recapture (FTB 3531): the tax limits the credit, Part IV spreads it oldest first, Schedule P (540) Section B2 line 16 after the Section A1 prison inmate labor credit, Form 540 lines 43, 44 and 63.",
  taxYear: BALWER_TAX_YEAR,
  userId: BALWER_USER_ID,
  verification: "unverified",
  facts: balwerFacts,
  decisions: balwerDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: balwerExpected(formId),
    goldenPdfPath: lockedGoldenPath("balwer", formId),
  })),
};
