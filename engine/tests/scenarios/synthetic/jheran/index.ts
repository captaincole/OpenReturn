/*
 * A made-up single filer in Texas (README.md): one W-2, and his answers about
 * four section 721(c) properties he contributed to a Singapore partnership
 * under the gain deferral method, so that his Schedule G (Form 8865) prints
 * with nearly every line filled. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jheranDecisions } from "./decisions.js";
import { jheranExpected } from "./expected.js";
import { JHERAN_TAX_YEAR, JHERAN_USER_ID, jheranFacts } from "./facts.js";

const FORM_IDS = [
  "form-8865-schedule-g",
  "form-8865-schedule-h",
  "form-8865-schedule-o",
  "form-8865",
  "form-8865-schedule-k-1",
  "schedule-e",
  "schedule-1",
  "form-1040",
];

export const jheranScenario: Scenario = {
  name: "jheran",
  description:
    "Single TX filer with one W-2 who applies the gain deferral method to four properties contributed to a Singapore partnership: Schedule G (Form 8865) with a partial acceleration event and a section 367 transfer, and his own Schedule K-1 (Form 8865) share on Schedule E.",
  verification: "unverified",
  taxYear: JHERAN_TAX_YEAR,
  userId: JHERAN_USER_ID,
  facts: jheranFacts,
  decisions: jheranDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jheranExpected(formId),
    goldenPdfPath: lockedGoldenPath("jheran", formId),
  })),
};
