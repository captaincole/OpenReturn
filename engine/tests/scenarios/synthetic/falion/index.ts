/*
 * A made-up single filer in Texas (README.md): German tax on wages, a
 * controlled foreign corporation with no income that agreed to a boycott clause
 * in Qatar, and no IC-DISC stock. Schedule A (Form 5713) figures the
 * international boycott factor, and Schedule C applies it: Form 1116 line 34
 * and Schedule 3 line 1.
 * Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { falionDecisions } from "./decisions.js";
import { falionExpected } from "./expected.js";
import { FALION_TAX_YEAR, FALION_USER_ID, falionFacts } from "./facts.js";

const FORM_IDS = [
  "form-5713-schedule-a",
  "form-5713-schedule-c",
  "form-1116",
  "form-5713",
  "schedule-3",
  "form-1040",
];

export const falionScenario: Scenario = {
  name: "falion",
  description:
    "Single TX filer whose CFC agreed to a boycott clause: the boycott factor of Schedule A (Form 5713), applied on Schedule C, reduces the foreign tax credit on Form 1116 line 34.",
  verification: "unverified",
  taxYear: FALION_TAX_YEAR,
  userId: FALION_USER_ID,
  facts: falionFacts,
  decisions: falionDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: falionExpected(formId),
    goldenPdfPath: lockedGoldenPath("falion", formId),
  })),
};
