/*
 * Made-up taxpayer (README.md): a single Austin, Texas filer with a W-2, an
 * S corporation that sent no 2025 K-1 by the due date (his estimates on the
 * return, Form 8082 lines 8 to 11 with column (c) 0) and an estate whose K-1
 * marks a final year that is not final (a second Form 8082 with Part III
 * only). Federal only. No answer key: the expected values are hand-checked,
 * locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { urienDecisions } from "./decisions.js";
import { urienExpected } from "./expected.js";
import { URIEN_TAX_YEAR, URIEN_USER_ID, urienFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-b", "schedule-e", "schedule-1", "form-8082", "form-1040"];

export const urienScenario: Scenario = {
  name: "urien",
  description:
    "Single Texas filer: a W-2, an S corporation that filed no return and sent no K-1 by the due date (estimated boxes 1, 4, 5a and 5b on Schedules E and B and Form 1040) and an estate K-1 with a wrong final-year box: two Forms 8082, notices of inconsistent treatment.",
  taxYear: URIEN_TAX_YEAR,
  userId: URIEN_USER_ID,
  verification: "unverified",
  facts: urienFacts,
  decisions: urienDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: urienExpected(formId),
    goldenPdfPath: lockedGoldenPath("urien", formId),
  })),
};
