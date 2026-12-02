/*
 * A made-up married couple in Nevada (README.md): each spouse files a Form
 * 8606. Aeron: nondeductible contributions with basis, IRA distributions, a
 * repaid adoption distribution (line 6, the Line 15c Worksheet, line 14) and a
 * Roth conversion (Part II). Ilvane: a backdoor Roth conversion and a Roth IRA
 * distribution within her basis (Part III, line 22 with an earlier worksheet
 * amount). Form 1040 line 4b adds both forms. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { aeronDecisions } from "./decisions.js";
import { aeronExpected } from "./expected.js";
import { AERON_TAX_YEAR, AERON_USER_ID, aeronFacts } from "./facts.js";

const FORM_IDS = ["form-8606", "form-1040"];

export const aeronScenario: Scenario = {
  name: "aeron",
  description:
    "MFJ NV couple, two Forms 8606: basis, distributions, a repaid adoption distribution and a Roth conversion; a backdoor Roth and a Roth IRA distribution (Form 1040 line 4b adds both).",
  verification: "unverified",
  taxYear: AERON_TAX_YEAR,
  userId: AERON_USER_ID,
  facts: aeronFacts,
  decisions: aeronDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: aeronExpected(formId),
    goldenPdfPath: lockedGoldenPath("aeron", formId),
  })),
};
