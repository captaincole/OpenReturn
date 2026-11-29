/*
 * A made-up single filer in Nevada (README.md): a W-2, and 60% of a Dutch
 * company that made four cash distributions in 2025. Schedule R (Form 5471)
 * with ten rows across every code section of the instructions' example, and
 * the exchange gain on her PTEP on Schedule 1 line 8z. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { pelivarDecisions } from "./decisions.js";
import { pelivarExpected } from "./expected.js";
import { PELIVAR_TAX_YEAR, PELIVAR_USER_ID, pelivarFacts } from "./facts.js";

const FORM_IDS = ["form-5471-schedule-r", "schedule-1", "form-1040"];

export const pelivarScenario: Scenario = {
  name: "pelivar",
  description:
    "Single NV filer: a W-2 and 60% of a Dutch CFC that made four cash distributions (Schedule R (Form 5471), ten rows; the PTEP exchange gain on Schedule 1 line 8z).",
  verification: "unverified",
  taxYear: PELIVAR_TAX_YEAR,
  userId: PELIVAR_USER_ID,
  facts: pelivarFacts,
  decisions: pelivarDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: pelivarExpected(formId),
    goldenPdfPath: lockedGoldenPath("pelivar", formId),
  })),
};
