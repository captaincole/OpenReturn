/*
 * A made-up married couple in Texas (README.md). Selucia is a U.S. shareholder
 * of twelve controlled foreign corporations and files Schedule A (Form 8992):
 * page 1 and a continuation sheet, with Form 8992. Federal only. Form 8992's
 * Part II line 5 goes to Schedule 1 line 8o and Form 1040 line 8.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { seluciaDecisions } from "./decisions.js";
import { seluciaExpected } from "./expected.js";
import { SELUCIA_TAX_YEAR, SELUCIA_USER_ID, seluciaFacts } from "./facts.js";

const FORM_IDS = ["form-8992-schedule-a", "form-8992", "schedule-1", "form-1040"];

export const seluciaScenario: Scenario = {
  name: "selucia",
  description:
    "MFJ TX couple; she owns twelve CFCs (eight with tested income, four with a tested loss): Schedule A (Form 8992) page 1 and a continuation sheet, with the allocation of the inclusion to each tested income CFC.",
  verification: "unverified",
  taxYear: SELUCIA_TAX_YEAR,
  userId: SELUCIA_USER_ID,
  facts: seluciaFacts,
  decisions: seluciaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: seluciaExpected(formId),
    goldenPdfPath: lockedGoldenPath("selucia", formId),
  })),
};
