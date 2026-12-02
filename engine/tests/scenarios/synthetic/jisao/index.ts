/*
 * Made-up taxpayer (README.md): a single full-year California resident whose
 * Schedule CA (540) holds Treasury interest (line 2 column B), out-of-state
 * municipal interest and post-2018 alimony (column C), California lottery
 * winnings, an HSA's medical bills on Part II line 4, and the stated Part II
 * differences (lines 6, 13, 16, 19, 20 and 27). No answer key: the expected
 * values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { jisaoDecisions } from "./decisions.js";
import { jisaoExpected } from "./expected.js";
import { JISAO_TAX_YEAR, JISAO_USER_ID, jisaoFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-b",
  "schedule-1",
  "form-8889",
  "schedule-a",
  "form-1040",
  "schedule-ca",
  "schedule-p",
  "form-540",
];

export const jisaoScenario: Scenario = {
  name: "jisao",
  description:
    "Single Oakland filer whose Schedule CA (540) takes stated California differences: Treasury and out-of-state bond interest, post-2018 alimony, lottery winnings, HSA medical bills and Part II lines 6, 13, 16, 19, 20 and 27.",
  taxYear: JISAO_TAX_YEAR,
  userId: JISAO_USER_ID,
  verification: "unverified",
  facts: jisaoFacts,
  decisions: jisaoDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: jisaoExpected(formId),
    goldenPdfPath: lockedGoldenPath("jisao", formId),
  })),
};
