/*
 * A made-up single filer in Reno (README.md): a hauling business and a duplex,
 * each with its own Form 4562. The business fills Form 4562 Parts I to VI:
 * section 179 with a carryover and the business income limit, the special
 * allowance, lines 15 to 20e, Part V listed property of 2025 and of earlier
 * years with the automobile limits, Sections B and C, and amortization. The
 * duplex fills line 20c. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { amatheraDecisions } from "./decisions.js";
import { amatheraExpected } from "./expected.js";
import { AMATHERA_TAX_YEAR, AMATHERA_USER_ID, amatheraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "form-4562",
  "schedule-c",
  "schedule-e",
  "form-8582",
  "schedule-1",
  "form-8995",
  "form-1040",
];

export const amatheraScenario: Scenario = {
  name: "amathera",
  description:
    "Single NV hauling contractor with a duplex: Form 4562 Parts I-VI (section 179 with the business income limit and a carryover, lines 14-20e, listed property of 2025 and earlier years with the automobile limits, Sections B and C, amortization) and a second copy for an ADS rental building.",
  verification: "unverified",
  taxYear: AMATHERA_TAX_YEAR,
  userId: AMATHERA_USER_ID,
  facts: amatheraFacts,
  decisions: amatheraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: amatheraExpected(formId),
    goldenPdfPath: lockedGoldenPath("amathera", formId),
  })),
};
