/*
 * Made-up taxpayer (README.md): a single full-year California resident whose
 * partnership sold a certified historic building two full years after it was
 * placed in service, so 60% of her State Historic Rehabilitation Tax Credit
 * is recaptured: FTB 3835 line 7, Form 540 line 63. No answer key: the
 * expected values are hand-checked, locked engine output.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { myrelleDecisions } from "./decisions.js";
import { myrelleExpected } from "./expected.js";
import { MYRELLE_TAX_YEAR, MYRELLE_USER_ID, myrelleFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = ["form-8959", "schedule-2", "form-1040", "schedule-ca", "form-3835", "form-540"];

export const myrelleScenario: Scenario = {
  name: "myrelle",
  description:
    "Single Sacramento filer whose partnership sold a certified historic building in its third year: 60% of her $40,000 State Historic Rehabilitation Tax Credit is recaptured on FTB 3835 line 7 and Form 540 line 63.",
  taxYear: MYRELLE_TAX_YEAR,
  userId: MYRELLE_USER_ID,
  verification: "unverified",
  facts: myrelleFacts,
  decisions: myrelleDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: myrelleExpected(formId),
    goldenPdfPath: lockedGoldenPath("myrelle", formId),
  })),
};
