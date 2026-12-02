/*
 * A made-up single filer in Texas (README.md): W-2 wages, two Form 1099-Bs and
 * a forward contract with section 1256 contracts (Form 6781 Part I, box D
 * answered no), straddles (Part II) and positions held at year end (Part III).
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jaichimDecisions } from "./decisions.js";
import { jaichimExpected } from "./expected.js";
import { JAICHIM_TAX_YEAR, JAICHIM_USER_ID, jaichimFacts } from "./facts.js";

const FORM_IDS = ["form-6781", "schedule-d", "form-1040"];

export const jaichimScenario: Scenario = {
  name: "jaichim",
  description:
    "Single TX filer: section 1256 futures with a net loss and no carryback, straddles with deferred losses, and year-end positions (Form 6781 Parts I–III, Schedule D lines 4 and 11).",
  verification: "unverified",
  taxYear: JAICHIM_TAX_YEAR,
  userId: JAICHIM_USER_ID,
  facts: jaichimFacts,
  decisions: jaichimDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jaichimExpected(formId),
    goldenPdfPath: lockedGoldenPath("jaichim", formId),
  })),
};
