/*
 * A made-up married couple in Puerto Rico (README.md): bona fide residents
 * who exclude their Puerto Rico income, with a W-2 from a U.S. government
 * office, two children under 17 and a son of 17. Schedule 8812 line 2a, the
 * Puerto Rico route to Part II-B and line 21 with Form 499R-2/W-2PR taxes;
 * Form 1040 line 12e shared by gross income. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { harnanDecisions } from "./decisions.js";
import { harnanExpected } from "./expected.js";
import { HARNAN_TAX_YEAR, HARNAN_USER_ID, harnanFacts } from "./facts.js";

const FORM_IDS = ["schedule-8812", "form-1040"];

export const harnanScenario: Scenario = {
  name: "harnan",
  description:
    "MFJ bona fide residents of Puerto Rico: excluded Puerto Rico income on Schedule 8812 line 2a, Part II-B through the Puerto Rico route with Form 499R-2/W-2PR taxes on line 21, and the standard deduction shared by gross income (Form 1040 lines 12e, 19, 28).",
  verification: "unverified",
  taxYear: HARNAN_TAX_YEAR,
  userId: HARNAN_USER_ID,
  facts: harnanFacts,
  decisions: harnanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: harnanExpected(formId),
    goldenPdfPath: lockedGoldenPath("harnan", formId),
  })),
};
