/*
 * Made-up taxpayers (README.md): a young married couple filing jointly,
 * full-year California residents in Fresno, with a three-year-old son and one
 * W-2. They file Form 540 2EZ; FTB 3514 files with it and gives the EITC, the
 * Young Child Tax Credit and the Foster Youth Tax Credit (lines 23a to 23c).
 * No answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { chesmalDecisions } from "./decisions.js";
import { chesmalExpected } from "./expected.js";
import { CHESMAL_TAX_YEAR, CHESMAL_USER_ID, chesmalFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-eic", "schedule-8812", "form-1040", "form-3514", "form-540-2ez"];

export const chesmalScenario: Scenario = {
  name: "chesmal",
  description:
    "MFJ Fresno renters with a three-year-old and one W-2, a former foster youth: Form 540 2EZ with FTB 3514's EITC, YCTC and FYTC.",
  taxYear: CHESMAL_TAX_YEAR,
  userId: CHESMAL_USER_ID,
  verification: "unverified",
  facts: chesmalFacts,
  decisions: chesmalDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: chesmalExpected(formId),
    goldenPdfPath: lockedGoldenPath("chesmal", formId),
  })),
};
