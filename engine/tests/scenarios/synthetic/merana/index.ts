/*
 * A made-up single filer in Nevada (README.md): a W-2, a weekend bike repair
 * business, and three clean vehicles placed in service in 2025, one Schedule A
 * (Form 8936) each: a commercial electric van (Part V), a new electric car
 * with 40% business use (Parts II and III) and a used electric car (Part IV).
 * Form 8936, Form 3800 lines 1y and 1aa, Schedule 3 lines 6a, 6f and 6m.
 * Federal only. UNVERIFIED: no answer key; the expected values are engine
 * output checked by hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { meranaDecisions } from "./decisions.js";
import { meranaExpected } from "./expected.js";
import { MERANA_TAX_YEAR, MERANA_USER_ID, meranaFacts } from "./facts.js";

const FORM_IDS = [
  "form-8936-schedule-a",
  "form-8936",
  "form-3800",
  "form-6251",
  "schedule-3",
  "form-1040",
  "schedule-1",
  "schedule-2",
  "schedule-c",
  "schedule-se",
  "form-8995",
];

export const meranaScenario: Scenario = {
  name: "merana",
  description:
    "Single NV filer with a W-2 and a bike repair business: three clean vehicles, one Schedule A (Form 8936) each (commercial van, new car with business use, used car); Form 8936 Parts I–V, Form 3800 lines 1y and 1aa, Schedule 3 lines 6a, 6f and 6m.",
  verification: "unverified",
  taxYear: MERANA_TAX_YEAR,
  userId: MERANA_USER_ID,
  facts: meranaFacts,
  decisions: meranaDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: meranaExpected(formId),
    goldenPdfPath: lockedGoldenPath("merana", formId),
  })),
};
