/*
 * Publicly disclosed 2025 federal return (Matthew Mahan & Silviawedad Scandar):
 * MFJ with $493k W-2s, partnership K-1 entire passive disposition (NMCS LLC),
 * California Schedule H with FUTA credit reduction, Form 2441 dependent care,
 * 2025 SALT phasedown ($37,793), Form 8959, Form 8960, and Form 8995-A +
 * Schedule C. Federal only.
 */

import { lockedGoldenPath } from "../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../types.js";
import { mahanDecisions } from "./decisions.js";
import { mahanExpected } from "./expected.js";
import { MAHAN_TAX_YEAR, MAHAN_USER_ID, mahanFacts } from "./facts.js";

const FORM_IDS = [
  "schedule-c",
  "schedule-se",
  "schedule-e",
  "schedule-b",
  "schedule-1",
  "schedule-a",
  "schedule-h",
  "form-2441",
  "form-8959",
  "form-8960",
  "form-8995-a-schedule-c",
  "form-8995-a",
  "schedule-2",
  "schedule-3",
  "schedule-8812",
  "form-1040",
];

export const mahanScenario: Scenario = {
  name: "mahan",
  description:
    "MFJ filers: $493k W-2s, final passive K-1 (1065), CA Schedule H (credit reduction), Form 2441, 2025 SALT phasedown ($37,793), Forms 8959/8960/8995-A → $4,754 applied to 2026.",
  taxYear: MAHAN_TAX_YEAR,
  preparer: { kind: "cpa", name: "Wheeler Accountants LLP" },
  userId: MAHAN_USER_ID,
  facts: mahanFacts,
  decisions: mahanDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: mahanExpected(formId),
    goldenPdfPath: lockedGoldenPath("mahan", formId),
  })),
};
