/*
 * A made-up taxpayer (README.md): single, a full-year California resident, with
 * an early 401(k) payout (part of it under exception 05), a SIMPLE IRA payout
 * in its first two years and a taxable Archer MSA distribution. FTB 3805P fills
 * Parts I and III, leaves Part II and the signature area blank by rule, and its
 * tax reaches Form 540 line 63. No answer key: the expected values are
 * hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { kereneDecisions } from "./decisions.js";
import { kereneExpected } from "./expected.js";
import { KERENE_TAX_YEAR, KERENE_USER_ID, kereneFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8853",
  "form-5329",
  "schedule-1",
  "schedule-2",
  "form-1040",
  "schedule-ca",
  "form-3805p",
  "form-540",
];

export const kereneScenario: Scenario = {
  name: "kerene",
  description:
    "Single Sacramento filer: an early 401(k) payout with exception 05, a SIMPLE IRA payout (code S) and a taxable Archer MSA distribution; FTB 3805P Parts I to III and Form 540 line 63.",
  taxYear: KERENE_TAX_YEAR,
  userId: KERENE_USER_ID,
  verification: "unverified",
  facts: kereneFacts,
  decisions: kereneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: kereneExpected(formId),
    goldenPdfPath: lockedGoldenPath("kerene", formId),
  })),
};
