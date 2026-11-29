/*
 * Made-up taxpayer (README.md): a single Sacramento resident whose only
 * California low-income housing credits are a trust's nonpassive K-1 credit
 * and a 2024 carryover: FTB 3521 with no FTB 3801-CR, Form 540 line 43. No
 * answer key: the expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { tianaDecisions } from "./decisions.js";
import { tianaExpected } from "./expected.js";
import { TIANA_TAX_YEAR, TIANA_USER_ID, tianaFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-3521", "form-540"];

export const tianaScenario: Scenario = {
  name: "tiana",
  description:
    "Single Sacramento filer with a California low-income housing credit from a trust's K-1 (not passive) and a 2024 carryover: FTB 3521 with no FTB 3801-CR, Form 540 line 43.",
  taxYear: TIANA_TAX_YEAR,
  userId: TIANA_USER_ID,
  verification: "unverified",
  facts: tianaFacts,
  decisions: tianaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: tianaExpected(formId),
    goldenPdfPath: lockedGoldenPath("tiana", formId),
  })),
};
