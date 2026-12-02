/*
 * Made-up taxpayers (README.md): a married couple filing jointly, full-year
 * California residents who rent their home in San Francisco. Form 540 fills
 * the lines finished last: the header answers, the renter's credit, Form
 * 592-B withholding, use tax from the lookup table, the amount applied to 2026
 * estimated tax, the contributions, the split direct deposit and the Side 5
 * and 6 choices. No answer key: the expected values are hand-checked, locked
 * engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jarnaDecisions } from "./decisions.js";
import { jarnaExpected } from "./expected.js";
import { JARNA_TAX_YEAR, JARNA_USER_ID, jarnaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-b", "form-1040", "schedule-ca", "form-540"];

export const jarnaScenario: Scenario = {
  name: "jarna",
  description:
    "MFJ San Francisco renters: two W-2s, savings interest with Form 592-B withholding; Form 540 renter's credit, lookup-table use tax, line 98, contributions, split direct deposit, header answers, preparer and designee.",
  taxYear: JARNA_TAX_YEAR,
  userId: JARNA_USER_ID,
  verification: "unverified",
  facts: jarnaFacts,
  decisions: jarnaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jarnaExpected(formId),
    goldenPdfPath: lockedGoldenPath("jarna", formId),
  })),
};
