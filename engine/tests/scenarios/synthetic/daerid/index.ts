/*
 * A made-up married couple in Washington (README.md): two W-2s, and the sale
 * of their main home with a Form 1099-S and a gain above the $500,000
 * exclusion. Federal only. UNVERIFIED: no answer key; the expected values are
 * engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { daeridDecisions } from "./decisions.js";
import { daeridExpected } from "./expected.js";
import { DAERID_TAX_YEAR, DAERID_USER_ID, daeridFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8949", "schedule-d", "form-8959", "form-8960", "schedule-2", "form-1040"];

export const daeridScenario: Scenario = {
  name: "daerid",
  description:
    "MFJ WA couple: two W-2s; sold their main home with a Form 1099-S at a $546,600 gain, $500,000 excluded (code EH), $46,600 taxed with NIIT.",
  verification: "unverified",
  taxYear: DAERID_TAX_YEAR,
  userId: DAERID_USER_ID,
  facts: daeridFacts,
  decisions: daeridDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: daeridExpected(formId),
    goldenPdfPath: lockedGoldenPath("daerid", formId),
  })),
};
