/*
 * Made-up taxpayers (README.md): a married couple filing jointly, full-year
 * California residents in Sacramento, with two children, a W-2, a pension,
 * interest, dividends and fund distributions. They rent and file Form 540
 * 2EZ, with the 2EZ Table, the senior exemption, the renter's credit, use tax,
 * two contributions and a refund split between two accounts. No answer key:
 * the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { adelornaDecisions } from "./decisions.js";
import { adelornaExpected } from "./expected.js";
import { ADELORNA_TAX_YEAR, ADELORNA_USER_ID, adelornaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-1-a", "schedule-8812", "form-1040", "form-540-2ez"];

export const adelornaScenario: Scenario = {
  name: "adelorna",
  description:
    "MFJ Sacramento renters: a W-2, a pension, interest, dividends and fund distributions, two children, a senior spouse; Form 540 2EZ with the renter's credit, use tax, contributions and a split refund.",
  taxYear: ADELORNA_TAX_YEAR,
  userId: ADELORNA_USER_ID,
  verification: "unverified",
  facts: adelornaFacts,
  decisions: adelornaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: adelornaExpected(formId),
    goldenPdfPath: lockedGoldenPath("adelorna", formId),
  })),
};
