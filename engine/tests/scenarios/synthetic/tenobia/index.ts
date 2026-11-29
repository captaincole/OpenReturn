/*
 * A made-up married couple in Texas (README.md): Tenobia's civil engineering
 * firm (Schedule C) owns key-person life insurance on 4 of its 14 employees,
 * one without a valid consent, so Form 8925 files with lines 1 to 4b. Corvin
 * has a W-2. Federal only. UNVERIFIED: no answer key; the expected values are
 * engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { tenobiaDecisions } from "./decisions.js";
import { tenobiaExpected } from "./expected.js";
import { TENOBIA_TAX_YEAR, TENOBIA_USER_ID, tenobiaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8925",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "schedule-2",
  "form-1040",
];

export const tenobiaScenario: Scenario = {
  name: "tenobia",
  description:
    "MFJ TX couple: a Schedule C engineering firm with employer-owned life insurance on 4 of 14 employees, one without a valid consent (Form 8925 lines 1 to 4b), and a W-2.",
  verification: "unverified",
  taxYear: TENOBIA_TAX_YEAR,
  userId: TENOBIA_USER_ID,
  facts: tenobiaFacts,
  decisions: tenobiaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: tenobiaExpected(formId),
    goldenPdfPath: lockedGoldenPath("tenobia", formId),
  })),
};
