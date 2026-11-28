/*
 * A made-up married couple in Nevada (README.md): two W-2s, and each spouse
 * asks for IRS letters in another language, so the return carries two
 * Schedules LEP. Federal only. UNVERIFIED: no answer key; the expected values
 * are engine output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { samitsuDecisions } from "./decisions.js";
import { samitsuExpected } from "./expected.js";
import { SAMITSU_TAX_YEAR, SAMITSU_USER_ID, samitsuFacts } from "./facts.js";

const FORM_IDS = ["schedule-lep", "form-1040"];

export const samitsuScenario: Scenario = {
  name: "samitsu",
  description:
    "MFJ NV couple with two W-2s; each spouse files a Schedule LEP (Japanese for the taxpayer, Portuguese for the spouse), two copies on one return.",
  verification: "unverified",
  taxYear: SAMITSU_TAX_YEAR,
  userId: SAMITSU_USER_ID,
  facts: samitsuFacts,
  decisions: samitsuDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: samitsuExpected(formId),
    goldenPdfPath: lockedGoldenPath("samitsu", formId),
  })),
};
