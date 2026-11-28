/*
 * Made-up taxpayer (README.md): a single full-year California resident with a
 * College Access Tax Credit from her own CEFA certificate, an S corporation's
 * K-1 and a 2024 carryover, deducted on Schedule A and taken back out on
 * Schedule CA (540) line 11 column B, next to Colorado tax and a PTE elective
 * tax credit: Schedule P (540) Section B2 line 16, Form 540 line 45. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { nargDecisions } from "./decisions.js";
import { nargExpected } from "./expected.js";
import { NARG_TAX_YEAR, NARG_USER_ID, nargFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8959",
  "schedule-2",
  "schedule-a",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-3592",
  "schedule-s",
  "form-3804-cr",
  "form-540",
];

export const nargScenario: Scenario = {
  name: "narg",
  description:
    "Single San Diego filer with a College Access Tax Credit (CEFA certificate, K-1 and carryover) on Schedule P (540) Section B2, the gift taken off Schedule CA line 11 column B, Colorado tax and a PTE elective tax credit: Form 540 line 45.",
  taxYear: NARG_TAX_YEAR,
  userId: NARG_USER_ID,
  verification: "unverified",
  facts: nargFacts,
  decisions: nargDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: nargExpected(formId),
    goldenPdfPath: lockedGoldenPath("narg", formId),
  })),
};
