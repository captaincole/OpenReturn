/*
 * A made-up single filer in Texas (README.md) with twelve qualified
 * opportunity fund investments: Form 8997 with every part over five rows, and
 * Schedule D's QOF question. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { larelleDecisions } from "./decisions.js";
import { larelleExpected } from "./expected.js";
import { LARELLE_TAX_YEAR, LARELLE_USER_ID, larelleFacts } from "./facts.js";

const FORM_IDS = ["form-8997", "form-8949", "schedule-d", "form-1040"];

export const larelleScenario: Scenario = {
  name: "larelle",
  description:
    "Single TX filer: Form 8997 with QOF investments held at the start, gains deferred in 2025, inclusion events (a gift, distributions, funds that ceased to qualify, a 7-year basis row) and the year-end holdings; Schedule D's QOF question.",
  verification: "unverified",
  taxYear: LARELLE_TAX_YEAR,
  userId: LARELLE_USER_ID,
  facts: larelleFacts,
  decisions: larelleDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: larelleExpected(formId),
    goldenPdfPath: lockedGoldenPath("larelle", formId),
  })),
};
