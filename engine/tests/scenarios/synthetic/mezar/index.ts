/*
 * Made-up taxpayers (README.md): a married couple filing jointly, full-year
 * California residents in Carmichael, with two W-2s and bank interest. They
 * file an amended Form 540 2EZ with Schedule X, prepared by a paid preparer,
 * with suffixes, a prior last name, an in-care-of line, a private mailbox and
 * a residence apart from the mailing address. No answer key: the expected
 * values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { mezarDecisions } from "./decisions.js";
import { mezarExpected } from "./expected.js";
import { MEZAR_TAX_YEAR, MEZAR_USER_ID, mezarFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "form-540-2ez", "schedule-x"];

export const mezarScenario: Scenario = {
  name: "mezar",
  description:
    "MFJ Carmichael homeowners: two W-2s and interest; an amended Form 540 2EZ with Schedule X, a paid preparer, suffixes, a prior name, an in-care-of line, a PMB and a residence apart from the mailing address.",
  taxYear: MEZAR_TAX_YEAR,
  userId: MEZAR_USER_ID,
  verification: "unverified",
  facts: mezarFacts,
  decisions: mezarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: mezarExpected(formId),
    goldenPdfPath: lockedGoldenPath("mezar", formId),
  })),
};
