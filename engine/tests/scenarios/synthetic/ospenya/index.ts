/*
 * A made-up single filer in Washington (README.md): two Forms 8275, one for
 * seven items of her own (Part IV holds line 7 and what does not fit) and one
 * for a bond fund's dividends (Part III). Federal only. UNVERIFIED: no answer
 * key; the expected values are engine output checked by hand, so a failure
 * means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { ospenyaDecisions } from "./decisions.js";
import { ospenyaExpected } from "./expected.js";
import { OSPENYA_TAX_YEAR, OSPENYA_USER_ID, ospenyaFacts } from "./facts.js";

const FORM_IDS = ["form-8275", "schedule-1", "form-1040"];

export const ospenyaScenario: Scenario = {
  name: "ospenya",
  description:
    "Single WA filer: two Forms 8275, seven items of her own (two amounts read from the return, line 7 and overflow in Part IV) and a bond fund's dividends with Part III.",
  verification: "unverified",
  taxYear: OSPENYA_TAX_YEAR,
  userId: OSPENYA_USER_ID,
  facts: ospenyaFacts,
  decisions: ospenyaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: ospenyaExpected(formId),
    goldenPdfPath: lockedGoldenPath("ospenya", formId),
  })),
};
