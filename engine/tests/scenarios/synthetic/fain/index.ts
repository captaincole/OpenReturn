/*
 * A made-up single taxpayer in Florida (README.md) with income from the U.S.
 * Virgin Islands: a W-2VI, a USVI bank, a USVI corporation and part of a
 * business. Form 8689 allocates part of the tax to the USVI, and its lines 41
 * and 46 reach Schedule 3 line 13z. Federal only. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { fainDecisions } from "./decisions.js";
import { fainExpected } from "./expected.js";
import { FAIN_TAX_YEAR, FAIN_USER_ID, fainFacts } from "./facts.js";

const FORM_IDS = [
  "form-8689",
  "schedule-c",
  "schedule-se",
  "form-8995",
  "schedule-1",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const fainScenario: Scenario = {
  name: "fain",
  description:
    "Single FL taxpayer with USVI income (W-2VI, USVI bank and corporation, part of a business): Form 8689 allocates the tax, Schedule 3 line 13z takes lines 41 and 46.",
  verification: "unverified",
  taxYear: FAIN_TAX_YEAR,
  userId: FAIN_USER_ID,
  facts: fainFacts,
  decisions: fainDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: fainExpected(formId),
    goldenPdfPath: lockedGoldenPath("fain", formId),
  })),
};
