/*
 * A made-up married couple in Nevada (README.md): the Form 1040 boxes that read
 * stated answers (the top of page 1, the Presidential Election Campaign, lines
 * 1b, 1d, 1i, 4c, 5c, 26, 35b to 36, the designee, the IP PINs and the paid
 * preparer) and the exclusions on lines 4b and 5b. Federal only. UNVERIFIED:
 * no answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { musengeDecisions } from "./decisions.js";
import { musengeExpected } from "./expected.js";
import { MUSENGE_TAX_YEAR, MUSENGE_USER_ID, musengeFacts } from "./facts.js";

const FORM_IDS = ["schedule-1-a", "form-1040"];

export const musengeScenario: Scenario = {
  name: "musenge",
  description:
    "MFJ NV couple: Army pay with combat pay elected for line 1i, household and Medicaid waiver pay, a QCD and a PSO exclusion, line 36, one refund account, the header boxes, designee, IP PINs and paid preparer.",
  verification: "unverified",
  taxYear: MUSENGE_TAX_YEAR,
  userId: MUSENGE_USER_ID,
  facts: musengeFacts,
  decisions: musengeDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: musengeExpected(formId),
    goldenPdfPath: lockedGoldenPath("musenge", formId),
  })),
};
