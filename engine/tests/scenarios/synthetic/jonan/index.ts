/*
 * A made-up single taxpayer in Texas (README.md): stock and digital asset
 * sales in all twelve boxes of Form 8949, with the column (f) codes and
 * column (g) amounts of a wash sale, fees, a nominee sale, a rollover and two
 * corrected terms, and twelve box A sales, so box A takes two pages.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jonanDecisions } from "./decisions.js";
import { jonanExpected } from "./expected.js";
import { JONAN_TAX_YEAR, JONAN_USER_ID, jonanFacts } from "./facts.js";

const FORM_IDS = ["form-8949", "schedule-d", "form-1040"];

export const jonanScenario: Scenario = {
  name: "jonan",
  description:
    "Single TX filer: sales in every Form 8949 box A to L, with column (f) codes and column (g) adjustments (W, E, T, N, R, and W with E on one row), and box A over two pages; Schedule D lines 1b, 2, 3, 8b, 9 and 10 take column (g).",
  verification: "unverified",
  taxYear: JONAN_TAX_YEAR,
  userId: JONAN_USER_ID,
  facts: jonanFacts,
  decisions: jonanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jonanExpected(formId),
    goldenPdfPath: lockedGoldenPath("jonan", formId),
  })),
};
