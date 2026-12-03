/*
 * A made-up married couple in Washington (README.md): foreign tax on wages
 * earned in Germany and Japan (general category), and two contested foreign
 * taxes with the provisional credit election: two Forms 7204 next to Form 1116.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { weilinDecisions } from "./decisions.js";
import { weilinExpected } from "./expected.js";
import { WEILIN_TAX_YEAR, WEILIN_USER_ID, weilinFacts } from "./facts.js";

const FORM_IDS = [
  "form-7204",
  "form-1116",
  "schedule-3",
  "form-1040",
  "schedule-2",
  "form-8959",
  "form-6251",
];

export const weilinScenario: Scenario = {
  name: "weilin",
  description:
    "Joint WA filers with German and Japanese tax on wages, two of the taxes contested: the provisional credit election on two Forms 7204, with Form 1116.",
  verification: "unverified",
  taxYear: WEILIN_TAX_YEAR,
  userId: WEILIN_USER_ID,
  facts: weilinFacts,
  decisions: weilinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: weilinExpected(formId),
    goldenPdfPath: lockedGoldenPath("weilin", formId),
  })),
};
