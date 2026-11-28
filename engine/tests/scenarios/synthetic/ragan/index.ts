/*
 * A made-up single filer in San Diego, California (README.md): an acoustics
 * lab (Schedule C) that does research, mostly in California, and a partner's
 * share of a partnership with a California research credit. FTB 3523
 * Section A, line 32 under the IRC section 41(g) limit, line 37, Part II with
 * a carryover; Schedule CA line 3 column B (the federal credit given back)
 * and column C (the California credit taken off); Form 540 line 43.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { raganDecisions } from "./decisions.js";
import { raganExpected } from "./expected.js";
import { RAGAN_TAX_YEAR, RAGAN_USER_ID, raganFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-1",
  "form-8995-a",
  "form-6765",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
  "schedule-ca",
  "form-3523",
  "form-540",
];

export const raganScenario: Scenario = {
  name: "ragan",
  description:
    "Single San Diego acoustics lab owner with California research and a partnership's California research credit: FTB 3523 Section A, lines 32 to 42 with the 41(g) limit and a carryover, Schedule CA line 3 columns B and C, Form 540 line 43.",
  verification: "unverified",
  taxYear: RAGAN_TAX_YEAR,
  userId: RAGAN_USER_ID,
  facts: raganFacts,
  decisions: raganDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: raganExpected(formId),
    goldenPdfPath: lockedGoldenPath("ragan", formId),
  })),
};
