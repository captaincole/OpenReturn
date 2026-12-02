/*
 * Made-up taxpayer (README.md): a single full-year California resident with
 * two large bonuses, uneven withholding, a late 540-ES payment and a waiver
 * request. FTB 5805 Parts I, II and III with Worksheet II, and Form 540 line
 * 113 with its FTB 5805 box. No answer key: the expected values are
 * hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { karldinDecisions } from "./decisions.js";
import { karldinExpected } from "./expected.js";
import { KARLDIN_TAX_YEAR, KARLDIN_USER_ID, karldinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "schedule-a",
  "form-1040",
  "schedule-ca",
  "schedule-s",
  "schedule-p",
  "form-540",
  "form-5805",
];

export const karldinScenario: Scenario = {
  name: "karldin",
  description:
    "Single San Jose sales executive with March and December bonuses: FTB 5805 Part I (waiver, annualized method, uneven withholding), Part II, Part III and Worksheet II, and Form 540 line 113 with its FTB 5805 box.",
  taxYear: KARLDIN_TAX_YEAR,
  userId: KARLDIN_USER_ID,
  verification: "unverified",
  facts: karldinFacts,
  decisions: karldinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: karldinExpected(formId),
    goldenPdfPath: lockedGoldenPath("karldin", formId),
  })),
};
