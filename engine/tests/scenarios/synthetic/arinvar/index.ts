/*
 * A made-up taxpayer (README.md): a single Washington resident with sales in
 * all six Form 8949 boxes, each with a column (g) adjustment, collectibles,
 * a REIT fund's 1099-DIV boxes 2b and 2d, and carryovers from last year.
 * Schedule D lines 18 and 19 send the tax to the Schedule D Tax Worksheet.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { arinvarDecisions } from "./decisions.js";
import { arinvarExpected } from "./expected.js";
import { ARINVAR_TAX_YEAR, ARINVAR_USER_ID, arinvarFacts } from "./facts.js";

/* Form 8949 is left out: its column (g) rows are not printed yet (schedule-d/QUESTIONS.md). */
const FORM_IDS = ["schedule-b", "schedule-d", "form-1040"];

export const arinvarScenario: Scenario = {
  name: "arinvar",
  description:
    "Single WA filer: sales in all six Form 8949 boxes with column (g) adjustments, collectibles and 1099-DIV boxes 2b and 2d (Schedule D lines 18 and 19, the Schedule D Tax Worksheet).",
  taxYear: ARINVAR_TAX_YEAR,
  userId: ARINVAR_USER_ID,
  verification: "unverified",
  facts: arinvarFacts,
  decisions: arinvarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: arinvarExpected(formId),
    goldenPdfPath: lockedGoldenPath("arinvar", formId),
  })),
};
