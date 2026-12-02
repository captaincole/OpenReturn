/*
 * A made-up couple in Wyoming (README.md): a ranch loss on a joint return
 * whose wages cover it, so Form 172 files with only line 1 and asks nothing
 * about the farming loss carryback. Federal only. UNVERIFIED: no answer key;
 * the expected values are engine output checked by hand, so a failure means
 * "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { darlinDecisions } from "./decisions.js";
import { darlinExpected } from "./expected.js";
import { DARLIN_TAX_YEAR, DARLIN_USER_ID, darlinFacts } from "./facts.js";

const FORM_IDS = ["form-172", "schedule-1", "form-1040", "schedule-f", "form-8995"];

export const darlinScenario: Scenario = {
  name: "darlin",
  description:
    "Joint WY filers: a $45,000 ranch loss that the wages cover, so Form 172 shows only line 1 ($9,900), the header's fiscal-year and foreign-address spaces stay blank, and no farming loss carryback answer is asked.",
  verification: "unverified",
  taxYear: DARLIN_TAX_YEAR,
  userId: DARLIN_USER_ID,
  facts: darlinFacts,
  decisions: darlinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: darlinExpected(formId),
    goldenPdfPath: lockedGoldenPath("darlin", formId),
  })),
};
