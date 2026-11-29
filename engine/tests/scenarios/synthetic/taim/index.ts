/*
 * A made-up married couple in Texas (README.md): two W-2s and a daughter born
 * in 2025. Taim files Form 4547 with the return: he opens a Trump account for
 * his daughter and elects the $1,000 pilot program contribution, and opens an
 * account for his son, who lives with his mother. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { taimDecisions } from "./decisions.js";
import { taimExpected } from "./expected.js";
import { TAIM_TAX_YEAR, TAIM_USER_ID, taimFacts } from "./facts.js";

const FORM_IDS = ["form-4547", "schedule-8812", "form-1040"];

export const taimScenario: Scenario = {
  name: "taim",
  description:
    "MFJ TX couple: two W-2s, a daughter born in 2025 (Form 4547: a Trump account and the pilot program contribution) and a son who lives with his mother (Form 4547: a Trump account, his own address).",
  verification: "unverified",
  taxYear: TAIM_TAX_YEAR,
  userId: TAIM_USER_ID,
  facts: taimFacts,
  decisions: taimDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: taimExpected(formId),
    goldenPdfPath: lockedGoldenPath("taim", formId),
  })),
};
