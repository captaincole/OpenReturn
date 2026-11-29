/*
 * A made-up former long-term resident in Texas who expatriated in 2021 under a
 * tax treaty and files her annual Form 8854 for 2025 (README.md): Part I and
 * Part III. Federal only. UNVERIFIED: no answer key; the expected values are
 * engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { isharaDecisions } from "./decisions.js";
import { isharaExpected } from "./expected.js";
import { ISHARA_TAX_YEAR, ISHARA_USER_ID, isharaFacts } from "./facts.js";

const FORM_IDS = ["form-8854", "form-1040"];

export const isharaScenario: Scenario = {
  name: "ishara",
  description:
    "Single TX former long-term resident (treaty, 2021): the annual Form 8854 with deferred-tax property, an eligible deferred compensation distribution and a nongrantor trust (Parts I and III; Form 1040 line 9 has no gap).",
  verification: "unverified",
  taxYear: ISHARA_TAX_YEAR,
  userId: ISHARA_USER_ID,
  facts: isharaFacts,
  decisions: isharaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: isharaExpected(formId),
    goldenPdfPath: lockedGoldenPath("ishara", formId),
  })),
};
