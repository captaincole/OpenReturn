/*
 * A made-up naturalized citizen in Texas who renounced U.S. citizenship on
 * October 15, 2025 (README.md): a covered expatriate by net worth, with seven
 * properties deemed sold. Form 8854 Parts I and II. Federal only. UNVERIFIED:
 * no answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { garenDecisions } from "./decisions.js";
import { garenExpected } from "./expected.js";
import { GAREN_TAX_YEAR, GAREN_USER_ID, garenFacts } from "./facts.js";

const FORM_IDS = ["form-8854", "form-8959", "schedule-2", "form-1040"];

export const garenScenario: Scenario = {
  name: "garen",
  description:
    "Single TX naturalized citizen who renounced in 2025: covered by net worth (tax average exactly $206,000), balance sheet, seven deemed sales with the $890,000 exclusion, (h)(2) and residency basis (Form 8854 Parts I–II; Form 1040 line 9 gap).",
  verification: "unverified",
  taxYear: GAREN_TAX_YEAR,
  userId: GAREN_USER_ID,
  facts: garenFacts,
  decisions: garenDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: garenExpected(formId),
    goldenPdfPath: lockedGoldenPath("garen", formId),
  })),
};
