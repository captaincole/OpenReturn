/*
 * A made-up single filer in Texas (README.md): a truck rental business above
 * the $31 million gross receipts test whose interest the limit allows in full.
 * The return is then tentative taxable income, so Form 8990 prints every line
 * of Section II from it (lines 6 to 22). A partnership and an S corporation
 * fill Schedules A and B. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { delanaDecisions } from "./decisions.js";
import { delanaExpected } from "./expected.js";
import { DELANA_TAX_YEAR, DELANA_USER_ID, delanaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8990",
  "schedule-b",
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995-a",
  "form-8959",
  "form-8960",
  "schedule-2",
  "form-1040",
];

export const delanaScenario: Scenario = {
  name: "delana",
  description:
    "Single TX filer: a rental business above the $31 million gross receipts test whose interest Form 8990 allows in full; the return is tentative taxable income, so Section II prints from it, and K-1s fill Schedules A and B.",
  verification: "unverified",
  taxYear: DELANA_TAX_YEAR,
  userId: DELANA_USER_ID,
  facts: delanaFacts,
  decisions: delanaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: delanaExpected(formId),
    goldenPdfPath: lockedGoldenPath("delana", formId),
  })),
};
