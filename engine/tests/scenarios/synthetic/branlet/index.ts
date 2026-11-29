/*
 * A made-up single taxpayer in Sacramento (README.md), a full-year California
 * resident. Branlet is the U.S. shareholder of one controlled foreign
 * corporation: Form 8992's line 5 goes to Schedule 1 line 8o, and California
 * takes it out again on Schedule CA (540) line 8o, column B. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { branletDecisions } from "./decisions.js";
import { branletExpected } from "./expected.js";
import { BRANLET_TAX_YEAR, BRANLET_USER_ID, branletFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "form-8992-schedule-a",
  "form-8992",
  "schedule-1",
  "form-1040",
  "schedule-ca",
  "form-540",
];

export const branletScenario: Scenario = {
  name: "branlet",
  description:
    "Single Sacramento resident with one CFC: Form 8992 line 5 on Schedule 1 line 8o, subtracted on Schedule CA (540) line 8o column B.",
  verification: "unverified",
  taxYear: BRANLET_TAX_YEAR,
  userId: BRANLET_USER_ID,
  facts: branletFacts,
  decisions: branletDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: branletExpected(formId),
    goldenPdfPath: lockedGoldenPath("branlet", formId),
  })),
};
