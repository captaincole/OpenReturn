/*
 * Made-up taxpayer (README.md): a single full-year California resident whose
 * only credit is a College Access Tax Credit a partnership passed through. It
 * is more than his tax: with no Schedule P (540), FTB 3592 line 6a takes the
 * tax, Form 540 line 43 names the credit and line 7 carries the rest. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { odrinDecisions } from "./decisions.js";
import { odrinExpected } from "./expected.js";
import { ODRIN_TAX_YEAR, ODRIN_USER_ID, odrinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-3592", "form-540"];

export const odrinScenario: Scenario = {
  name: "odrin",
  description:
    "Single Fresno filer whose only credit is a partnership's College Access Tax Credit, more than his tax: no Schedule P (540), Form 540 line 43, FTB 3592 line 7 carries the rest.",
  taxYear: ODRIN_TAX_YEAR,
  userId: ODRIN_USER_ID,
  verification: "unverified",
  facts: odrinFacts,
  decisions: odrinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: odrinExpected(formId),
    goldenPdfPath: lockedGoldenPath("odrin", formId),
  })),
};
