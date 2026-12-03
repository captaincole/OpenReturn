/*
 * A made-up single filer in Texas (README.md): a cabinet shop (Schedule C), a
 * fourplex that is a QBI trade or business (Schedule E), and a $24,000 qualified
 * business loss carried from 2024. Above the threshold, Form 8995-A figures the
 * deduction, and Schedule C (Form 8995-A) nets the carryforward (line 2) against
 * both rows in proportion to their QBI. The fourplex is passive (she is not a
 * real estate professional), so its rent is net investment income: Form 8960.
 * Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { ivaraDecisions } from "./decisions.js";
import { ivaraExpected } from "./expected.js";
import { IVARA_TAX_YEAR, IVARA_USER_ID, ivaraFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
export const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "form-8582",
  "schedule-1",
  "form-8995-a-schedule-c",
  "form-8995-a",
  "form-8959",
  "form-8960",
  "schedule-2",
  "form-1040",
];

export const ivaraScenario: Scenario = {
  name: "ivara",
  description:
    "Single TX filer with a cabinet shop and a QBI fourplex above the threshold, and a 2024 qualified business loss carryforward: Schedule C (Form 8995-A) line 2 netted against both rows, Form 8995-A line 2, Form 1040 line 13a.",
  verification: "unverified",
  taxYear: IVARA_TAX_YEAR,
  userId: IVARA_USER_ID,
  facts: ivaraFacts,
  decisions: ivaraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: ivaraExpected(formId),
    goldenPdfPath: lockedGoldenPath("ivara", formId),
  })),
};
