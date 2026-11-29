/*
 * A made-up married couple in Washington (README.md): two W-2s, and two
 * contributions to a partnership with a related foreign partner. A patent
 * under the gain deferral method and lab equipment with its gain recognized
 * file two Forms 8838-P; the equipment's gain is on Form 4797. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { nesuneDecisions } from "./decisions.js";
import { nesuneExpected } from "./expected.js";
import { NESUNE_TAX_YEAR, NESUNE_USER_ID, nesuneFacts } from "./facts.js";

const FORM_IDS = ["form-8838-p", "form-4797", "schedule-d", "schedule-1", "form-1040"];

export const nesuneScenario: Scenario = {
  name: "nesune",
  description:
    "MFJ WA couple with two W-2s who contribute a patent (gain deferral method) and lab equipment (gain recognized) to a partnership with a related foreign partner: two Forms 8838-P (line 1a both parts, line 1b), the equipment's gain on Form 4797.",
  verification: "unverified",
  taxYear: NESUNE_TAX_YEAR,
  userId: NESUNE_USER_ID,
  facts: nesuneFacts,
  decisions: nesuneDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: nesuneExpected(formId),
    goldenPdfPath: lockedGoldenPath("nesune", formId),
  })),
};
