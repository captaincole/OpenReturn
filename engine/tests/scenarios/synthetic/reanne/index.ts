/*
 * Made-up taxpayers (README.md): registered domestic partners in Davis. Each
 * federal return is single with the standard deduction; the California
 * return is married/RDP filing jointly and itemizes. Kirstian's federal
 * return and California amounts are stated. No answer key: the expected
 * values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { reanneDecisions } from "./decisions.js";
import { reanneExpected } from "./expected.js";
import { REANNE_TAX_YEAR, REANNE_USER_ID, reanneFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["schedule-a", "form-1040", "schedule-rdp", "schedule-ca", "form-540"];

export const reanneScenario: Scenario = {
  name: "reanne",
  description:
    "RDP couple, single federal returns with the standard deduction and a joint California return that itemizes: the partner's stated California amounts (state wages, withholding, payments, Schedule CA columns B and C, Schedule A) complete Form 540; Part II combines both Schedules A; the couple owes tax.",
  taxYear: REANNE_TAX_YEAR,
  userId: REANNE_USER_ID,
  verification: "unverified",
  facts: reanneFacts,
  decisions: reanneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: reanneExpected(formId),
    goldenPdfPath: lockedGoldenPath("reanne", formId),
  })),
};
