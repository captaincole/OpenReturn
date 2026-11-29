/*
 * A made-up single filer in Texas (README.md): she elects the LIFO inventory
 * method for her hardware store on Form 970, with Parts III, IV and V filled.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { dailinDecisions } from "./decisions.js";
import { dailinExpected } from "./expected.js";
import { DAILIN_TAX_YEAR, DAILIN_USER_ID, dailinFacts } from "./facts.js";

const FORM_IDS = ["form-970", "form-1040"];

export const dailinScenario: Scenario = {
  name: "dailin",
  description:
    "Single TX filer with W-2 wages who elects the LIFO inventory method for her hardware store on Form 970: specific goods and dollar-value IPIC methods, lines 6a to 6c on a prior year at lower of cost or market.",
  verification: "unverified",
  taxYear: DAILIN_TAX_YEAR,
  userId: DAILIN_USER_ID,
  facts: dailinFacts,
  decisions: dailinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: dailinExpected(formId),
    goldenPdfPath: lockedGoldenPath("dailin", formId),
  })),
};
