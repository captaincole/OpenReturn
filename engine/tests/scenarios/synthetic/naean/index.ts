/*
 * A made-up single filer in Nevada (README.md): a W-2, and 12% of an English
 * company controlled by a foreign group (Category 5b). Form 5471 with
 * Schedule I, and separate Schedule Q: a general category copy, a passive
 * category copy and the TOTAL copy. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { naeanDecisions } from "./decisions.js";
import { naeanExpected } from "./expected.js";
import { NAEAN_TAX_YEAR, NAEAN_USER_ID, naeanFacts } from "./facts.js";

const FORM_IDS = [
  "form-5471-schedule-q",
  "form-5471",
  "form-5471-schedule-i-1",
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
];

export const naeanScenario: Scenario = {
  name: "naean",
  description:
    "Single NV filer: a W-2 and 12% of a foreign-controlled English CFC (Category 5b): Form 5471 Schedule I on Schedule 1 line 8n, and separate Schedule Q for the general and passive categories with the TOTAL copy, and separate Schedule I-1 to Form 8992: the GILTI inclusion on Schedule 1 line 8o.",
  verification: "unverified",
  taxYear: NAEAN_TAX_YEAR,
  userId: NAEAN_USER_ID,
  facts: naeanFacts,
  decisions: naeanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: naeanExpected(formId),
    goldenPdfPath: lockedGoldenPath("naean", formId),
  })),
};
