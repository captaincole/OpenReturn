/*
 * Made-up taxpayer (README.md): a single full-year California resident who
 * claims her brother and her mother, both living in Tijuana with no SSN or
 * ITIN. Two FTB 3568s identify them, and Form 540 line 10 writes "no id" for
 * each and claims two dependent exemption credits. No answer key: the
 * expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { colavaereDecisions } from "./decisions.js";
import { colavaereExpected } from "./expected.js";
import { COLAVAERE_TAX_YEAR, COLAVAERE_USER_ID, colavaereFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-1040", "schedule-ca", "form-3568", "form-540"];

export const colavaereScenario: Scenario = {
  name: "colavaere",
  description:
    "Single Chula Vista filer with a W-2 who supports her brother and mother in Tijuana (no SSN or ITIN): two FTB 3568s and 'no id' on Form 540 line 10.",
  taxYear: COLAVAERE_TAX_YEAR,
  userId: COLAVAERE_USER_ID,
  verification: "unverified",
  facts: colavaereFacts,
  decisions: colavaereDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: colavaereExpected(formId),
    goldenPdfPath: lockedGoldenPath("colavaere", formId),
  })),
};
