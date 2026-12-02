/*
 * A made-up single filer in Texas (README.md): her S corporation K-1 has a
 * loss larger than her stock basis, so Form 7203 takes the rest from her
 * three loans to the company (two notes and an open account, one note
 * partly repaid at full basis), allows each item in proportion and carries
 * the rest to 2026. A W-2 from the same company. Federal only. UNVERIFIED:
 * no answer key; the expected values are engine output checked by hand, so
 * a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { coirenDecisions } from "./decisions.js";
import { coirenExpected } from "./expected.js";
import { COIREN_TAX_YEAR, COIREN_USER_ID, coirenFacts } from "./facts.js";

const FORM_IDS = [
  "form-7203",
  "schedule-e",
  "schedule-d",
  "form-8995",
  "form-172",
  "schedule-1",
  "form-1040",
];

export const coirenScenario: Scenario = {
  name: "coiren",
  description:
    "Single TX filer: an S corporation K-1 whose losses are more than the stock basis, so Form 7203 uses the debt basis of three loans (two notes, one partly repaid at full basis, and an open account) and carries the rest; other basis increases and decreases from the holding; a W-2.",
  verification: "unverified",
  taxYear: COIREN_TAX_YEAR,
  userId: COIREN_USER_ID,
  facts: coirenFacts,
  decisions: coirenDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: coirenExpected(formId),
    goldenPdfPath: lockedGoldenPath("coiren", formId),
  })),
};
