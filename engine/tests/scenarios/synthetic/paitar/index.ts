/*
 * A made-up married couple in Washington (README.md): the husband gives the
 * shares of his company to an English company for its shares and enters a
 * gain recognition agreement, so Form 8838 files with the joint return.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { paitarDecisions } from "./decisions.js";
import { paitarExpected } from "./expected.js";
import { PAITAR_TAX_YEAR, PAITAR_USER_ID, paitarFacts } from "./facts.js";

const FORM_IDS = ["form-926", "form-8838", "form-1040"];

export const paitarScenario: Scenario = {
  name: "paitar",
  description:
    "MFJ WA filers: a share exchange with an English company under a gain recognition agreement, so Form 8838 files (both spouses named, line 1 to December 31, 2033, items 5b and 5c over several rows); no gain on the return.",
  verification: "unverified",
  taxYear: PAITAR_TAX_YEAR,
  userId: PAITAR_USER_ID,
  facts: paitarFacts,
  decisions: paitarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: paitarExpected(formId),
    goldenPdfPath: lockedGoldenPath("paitar", formId),
  })),
};
