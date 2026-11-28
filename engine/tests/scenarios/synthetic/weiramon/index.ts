/*
 * A made-up taxpayer (README.md): single, a full-year California resident,
 * with a licensed cannabis testing laboratory, two partnerships that run
 * testing laboratories, and four exclusions from income. FTB 4197 fills five
 * Part I rows and two Part II rows; it changes no tax. No answer key: the
 * expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { weiramonDecisions } from "./decisions.js";
import { weiramonExpected } from "./expected.js";
import { WEIRAMON_TAX_YEAR, WEIRAMON_USER_ID, weiramonFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-c",
  "schedule-e",
  "schedule-se",
  "schedule-1",
  "schedule-2",
  "form-8995",
  "form-1040",
  "schedule-ca",
  "form-540",
  "form-4197",
];

export const weiramonScenario: Scenario = {
  name: "weiramon",
  description:
    "Single Sacramento filer: a W-2, a licensed cannabis testing lab on Schedule C, two testing-lab partnerships, and four exclusions; FTB 4197 Parts I and II.",
  taxYear: WEIRAMON_TAX_YEAR,
  userId: WEIRAMON_USER_ID,
  verification: "unverified",
  facts: weiramonFacts,
  decisions: weiramonDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: weiramonExpected(formId),
    goldenPdfPath: lockedGoldenPath("weiramon", formId),
  })),
};
