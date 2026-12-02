/*
 * A made-up single filer in Chico (README.md): the property of a closed
 * produce business sold, collected on installments and traded in two like-kind
 * exchanges. California's basis differs on the van, the orchard parcel and one
 * lot, so Schedule D-1 files and takes FTB 3805E (lines 4 and 15) and Form 8824
 * with California amounts (lines 5 and 16). UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { kwamesaDecisions } from "./decisions.js";
import { kwamesaExpected } from "./expected.js";
import { KWAMESA_TAX_YEAR, KWAMESA_USER_ID, kwamesaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-6252",
  "form-8824",
  "form-4797",
  "schedule-d",
  "schedule-1",
  "form-1040",
  "form-3805e",
  "schedule-d-1",
  "schedule-d-ca",
  "schedule-ca",
  "form-540",
];

export const kwamesaScenario: Scenario = {
  name: "kwamesa",
  description:
    "Single Chico filer: a closed business's van sold, an orchard parcel's installment payment and two like-kind exchanges, with California basis differences (Schedule D-1 lines 4, 5, 15 and 16; Schedule CA line 4; Schedule D (540) line 1).",
  verification: "unverified",
  taxYear: KWAMESA_TAX_YEAR,
  userId: KWAMESA_USER_ID,
  facts: kwamesaFacts,
  decisions: kwamesaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: kwamesaExpected(formId),
    goldenPdfPath: lockedGoldenPath("kwamesa", formId),
  })),
};
