/*
 * A made-up single filer in Texas (README.md): he gives cash, shares,
 * equipment and intangibles to a German company for its shares, so Form 926
 * files, with Form 8838 for the shares and Form 4797 for the equipment.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { couladinDecisions } from "./decisions.js";
import { couladinExpected } from "./expected.js";
import { COULADIN_TAX_YEAR, COULADIN_USER_ID, couladinFacts } from "./facts.js";

const FORM_IDS = [
  "form-926",
  "form-8838",
  "form-4797",
  "schedule-1",
  "form-8959",
  "form-8960",
  "schedule-2",
  "form-1040",
];

export const couladinScenario: Scenario = {
  name: "couladin",
  description:
    "Single TX filer: a section 351 transfer to a German company (Form 926 with cash, shares under a gain recognition agreement, equipment, a built-in loss, two section 367(d) intangibles and the 20-year inclusion), Form 8838 and Form 4797.",
  verification: "unverified",
  taxYear: COULADIN_TAX_YEAR,
  userId: COULADIN_USER_ID,
  facts: couladinFacts,
  decisions: couladinDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: couladinExpected(formId),
    goldenPdfPath: lockedGoldenPath("couladin", formId),
  })),
};
