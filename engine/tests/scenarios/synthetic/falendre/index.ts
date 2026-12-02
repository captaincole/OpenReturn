/*
 * A made-up single filer in Texas (README.md) who itemizes: a seller-financed
 * home (Schedule A line 8b with the seller's name, SSN and address), a credit
 * union loan on a Form 1098, and a loan from her uncle that went partly to a
 * car (the line 8 box). Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { falendreDecisions } from "./decisions.js";
import { falendreExpected } from "./expected.js";
import { FALENDRE_TAX_YEAR, FALENDRE_USER_ID, falendreFacts } from "./facts.js";

const FORM_IDS = ["schedule-a", "form-1040"];

export const falendreScenario: Scenario = {
  name: "falendre",
  description:
    "Single TX filer who itemizes: seller-financed home (Schedule A line 8b and the seller's name, SSN and address), a Form 1098 loan, a home loan partly used for a car (the line 8 box), sales tax election.",
  verification: "unverified",
  taxYear: FALENDRE_TAX_YEAR,
  userId: FALENDRE_USER_ID,
  facts: falendreFacts,
  decisions: falendreDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: falendreExpected(formId),
    goldenPdfPath: lockedGoldenPath("falendre", formId),
  })),
};
