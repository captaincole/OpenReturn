/*
 * A made-up single filer in Texas (README.md): one W-2, and her answers about
 * property she contributed to a German partnership, so that her Schedule O
 * (Form 8865) prints with nearly every line filled. Federal only. UNVERIFIED:
 * no answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { temaileDecisions } from "./decisions.js";
import { temaileExpected } from "./expected.js";
import { TEMAILE_TAX_YEAR, TEMAILE_USER_ID, temaileFacts } from "./facts.js";

const FORM_IDS = ["form-8865-schedule-o", "form-8865", "form-1040"];

export const temaileScenario: Scenario = {
  name: "temaile",
  description:
    "Single TX filer with one W-2 who contributed cash, stock, inventory, machines and intangibles to a German partnership: Schedule O (Form 8865) for a Category 3 filer, nothing on her own forms.",
  verification: "unverified",
  taxYear: TEMAILE_TAX_YEAR,
  userId: TEMAILE_USER_ID,
  facts: temaileFacts,
  decisions: temaileDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: temaileExpected(formId),
    goldenPdfPath: lockedGoldenPath("temaile", formId),
  })),
};
