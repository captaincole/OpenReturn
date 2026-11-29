/*
 * A made-up married couple in Washington (README.md). Ilyena is a U.S.
 * shareholder of three controlled foreign corporations: Form 8992 and its
 * Schedule A figure her GILTI inclusion, which goes to Schedule 1 line 8o and
 * Form 1040 line 8. Federal only. UNVERIFIED: no answer key; the expected
 * values are engine output checked by hand, so a failure means "the engine
 * changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { conailDecisions } from "./decisions.js";
import { conailExpected } from "./expected.js";
import { CONAIL_TAX_YEAR, CONAIL_USER_ID, conailFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8992-schedule-a", "form-8992", "schedule-1", "form-1040"];

export const conailScenario: Scenario = {
  name: "conail",
  description:
    "MFJ WA couple; the spouse owns three CFCs (two with tested income, one with a tested loss): Form 8992 Parts I and II, every line above 0, and the GILTI inclusion on Schedule 1 line 8o.",
  verification: "unverified",
  taxYear: CONAIL_TAX_YEAR,
  userId: CONAIL_USER_ID,
  facts: conailFacts,
  decisions: conailDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: conailExpected(formId),
    goldenPdfPath: lockedGoldenPath("conail", formId),
  })),
};
