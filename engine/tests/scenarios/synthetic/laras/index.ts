/*
 * A made-up single filer in Florida (README.md): a foreign corporation she
 * owns part of (not a CFC), a partnership and her grantor trust have
 * operations in boycotting countries, and the corporation and the partnership
 * got boycott requests.
 * Form 5713 with every Part I table and Part II. Federal only.
 * UNVERIFIED: no answer key; the expected values are engine output checked by
 * hand, so a failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { larasDecisions } from "./decisions.js";
import { larasExpected } from "./expected.js";
import { LARAS_TAX_YEAR, LARAS_USER_ID, larasFacts } from "./facts.js";

const FORM_IDS = ["form-5713", "schedule-3", "form-1040", "schedule-2", "form-6251"];

/*
 * Line 8, the AMT foreign tax credit, is blank only when line 10 is at least
 * line 7, and line 10 is a gap: line 9 reads it and is blank behind it (gapsOnRead.ts). The value
 * holds when line 8 is blank.
 */
const KNOWN_MISMATCHES = {
  "form-6251.0.line.9_tentative_minimum_tax":
    "Reads the gap on Form 6251 line 10 (the foreign tax credit, waiting for the boycott reduction): the value holds when line 8 is blank.",
};

export const larasScenario: Scenario = {
  name: "laras",
  description:
    "Single FL filer who reports boycott operations of her CFC, partnership and grantor trust, and boycott requests and agreements (Form 5713, lines 8 to 13b).",
  verification: "unverified",
  knownMismatches: KNOWN_MISMATCHES,
  taxYear: LARAS_TAX_YEAR,
  userId: LARAS_USER_ID,
  facts: larasFacts,
  decisions: larasDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: larasExpected(formId),
    goldenPdfPath: lockedGoldenPath("laras", formId),
  })),
};
