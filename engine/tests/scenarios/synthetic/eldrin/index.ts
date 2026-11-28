/*
 * A made-up single filer in Florida (README.md): a Schedule F hay farm that
 * paid family and medical leave to two hired hands under a written policy.
 * Form 8994 lines A to 3, the labor deduction it lowers (Schedule F line 22),
 * Form 3800 Part III line 4j and Schedule 3 line 6a. The farm's own scenario:
 * the engine does not split the self-employment tax deduction between a farm
 * and a business for Form 8995, so dav has the business. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { eldrinDecisions } from "./decisions.js";
import { eldrinExpected } from "./expected.js";
import { ELDRIN_TAX_YEAR, ELDRIN_USER_ID, eldrinFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8994",
  "schedule-f",
  "schedule-se",
  "schedule-1",
  "form-8995",
  "form-3800",
  "schedule-2",
  "schedule-3",
  "form-1040",
];

export const eldrinScenario: Scenario = {
  name: "eldrin",
  description:
    "Single FL filer: a Schedule F hay farm that paid family and medical leave to two hired hands; Form 8994 lines A to 3, Schedule F line 22 less the credit, Form 3800 line 4j, Schedule 3 line 6a.",
  verification: "unverified",
  taxYear: ELDRIN_TAX_YEAR,
  userId: ELDRIN_USER_ID,
  facts: eldrinFacts,
  decisions: eldrinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: eldrinExpected(formId),
    goldenPdfPath: lockedGoldenPath("eldrin", formId),
  })),
};
