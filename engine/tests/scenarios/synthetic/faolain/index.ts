/*
 * Made-up taxpayer (README.md): a head of household in Oakland, California,
 * with one daughter, a W-2 and a hair braiding business. A paid preparer
 * claims the California EITC on FTB 3514 and completes FTB 3596, every line.
 * No answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { faolainDecisions } from "./decisions.js";
import { faolainExpected } from "./expected.js";
import { FAOLAIN_TAX_YEAR, FAOLAIN_USER_ID, faolainFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "schedule-eic",
  "schedule-8812",
  "form-1040",
  "schedule-ca",
  "form-3514",
  "form-3532",
  "form-540",
  "form-3596",
];

export const faolainScenario: Scenario = {
  name: "faolain",
  description:
    "HOH Oakland stylist with a daughter, a W-2 and a braiding business; a paid preparer claims the California EITC and completes every line of FTB 3596.",
  taxYear: FAOLAIN_TAX_YEAR,
  userId: FAOLAIN_USER_ID,
  verification: "unverified",
  facts: faolainFacts,
  decisions: faolainDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: faolainExpected(formId),
    goldenPdfPath: lockedGoldenPath("faolain", formId),
  })),
};
