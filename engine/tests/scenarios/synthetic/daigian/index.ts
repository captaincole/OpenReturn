/*
 * Made-up taxpayer (README.md): a single full-year California resident with
 * W-2 wages and two repealed California credit carryovers that offset tax in
 * Schedule P (540) Section B2. Two credits do not attach Schedule P (540), so
 * FTB 3540 column (d) takes each up to the tax left, and Form 540 lines 43
 * and 44 take them by name and code. No answer key: the expected values are
 * hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { daigianDecisions } from "./decisions.js";
import { daigianExpected } from "./expected.js";
import { DAIGIAN_TAX_YEAR, DAIGIAN_USER_ID, daigianFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-3540", "form-540"];

export const daigianScenario: Scenario = {
  name: "daigian",
  description:
    "Single Davis lab manager with two repealed California credit carryovers in Section B2 and no Schedule P (540): FTB 3540 Part I with the tax limit, Form 540 lines 43 and 44.",
  taxYear: DAIGIAN_TAX_YEAR,
  userId: DAIGIAN_USER_ID,
  verification: "unverified",
  facts: daigianFacts,
  decisions: daigianDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: daigianExpected(formId),
    goldenPdfPath: lockedGoldenPath("daigian", formId),
  })),
};
