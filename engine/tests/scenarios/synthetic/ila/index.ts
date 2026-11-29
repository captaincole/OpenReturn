/*
 * A made-up Canadian citizen (README.md) who winters in Florida and claims the
 * closer connection exception to two foreign countries (Canada, then Mexico).
 * She files no U.S. return, so Form 8840 is mailed by itself. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { ilaDecisions } from "./decisions.js";
import { ilaExpected } from "./expected.js";
import { ILA_TAX_YEAR, ILA_USER_ID, ilaFacts } from "./facts.js";

const FORM_IDS = ["form-8840"];

export const ilaScenario: Scenario = {
  name: "ila",
  description:
    "Alien with 150/120/90 days who claims a closer connection to Canada, then Mexico (Form 8840 Parts I, III and IV, sent by itself; no Form 1040).",
  verification: "unverified",
  taxYear: ILA_TAX_YEAR,
  userId: ILA_USER_ID,
  facts: ilaFacts,
  decisions: ilaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: ilaExpected(formId),
    goldenPdfPath: lockedGoldenPath("ila", formId),
  })),
};
