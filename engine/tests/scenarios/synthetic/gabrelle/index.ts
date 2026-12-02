/*
 * Gabrelle (README.md): a made-up single filer in Texas, under 59½, with an
 * excess left in five kinds of accounts from 2024, a Roth IRA and an HSA over
 * the limit in 2025, an ABLE account over the limit, an inherited IRA short of
 * its required distribution and an early IRA distribution. Form 5329 Parts I
 * and III–IX, Schedule 2 line 8, Schedule 1 lines 13 and 20. Federal only.
 * UNVERIFIED: no outside answer key; the values are hand-checked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { gabrelleDecisions } from "./decisions.js";
import { gabrelleExpected } from "./expected.js";
import { GABRELLE_TAX_YEAR, GABRELLE_USER_ID, gabrelleFacts } from "./facts.js";

const FORM_IDS = ["form-5329", "schedule-2", "schedule-1", "form-8606", "form-8889", "form-1040"];

export const gabrelleScenario: Scenario = {
  name: "gabrelle",
  description:
    "Single TX filer under 59½: prior-year excesses in a traditional IRA, Roth IRA, Coverdell ESA, Archer MSA and HSA; a Roth IRA, HSA and ABLE excess for 2025; an inherited IRA short of its RMD with a waiver; an early IRA distribution (Form 5329 Parts I, III–IX).",
  verification: "unverified",
  taxYear: GABRELLE_TAX_YEAR,
  userId: GABRELLE_USER_ID,
  facts: gabrelleFacts,
  decisions: gabrelleDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: gabrelleExpected(formId),
    goldenPdfPath: lockedGoldenPath("gabrelle", formId),
  })),
};
