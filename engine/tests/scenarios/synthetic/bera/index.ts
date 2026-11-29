/*
 * A made-up single taxpayer in Washington (README.md) with income from Guam
 * and the CNMI: Guam wages, interest, dividends, alimony and unemployment;
 * CNMI interest, a share of her business and a prize. Form 5074 with both
 * columns: the self-employment and IRA shares of Part II, and Guam
 * withholding in Part III. Federal only. UNVERIFIED: no answer key; the
 * expected values are engine output checked by hand, so a failure means "the
 * engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { beraDecisions } from "./decisions.js";
import { beraExpected } from "./expected.js";
import { BERA_TAX_YEAR, BERA_USER_ID, beraFacts } from "./facts.js";

const FORM_IDS = [
  "form-5074",
  "schedule-c",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8606",
  "form-8995",
  "form-1040",
];

export const beraScenario: Scenario = {
  name: "bera",
  description:
    "Single WA filer with Guam and CNMI income: Guam W-2GU wages, interest, dividends, alimony and unemployment; a CNMI share of her Schedule C, CNMI interest and a prize (Form 5074 both columns, the self-employment and IRA shares, Guam withholding).",
  verification: "unverified",
  taxYear: BERA_TAX_YEAR,
  userId: BERA_USER_ID,
  facts: beraFacts,
  decisions: beraDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: beraExpected(formId),
    goldenPdfPath: lockedGoldenPath("bera", formId),
  })),
};
