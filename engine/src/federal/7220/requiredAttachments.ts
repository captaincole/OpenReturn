/*
 * The document a Form 7220 needs with the return. Line 10 No: "attach a
 * statement to the form attesting that no alterations or repairs were
 * performed to the facility during the tax year", with the taxpayer's name and
 * number, the facility's description, the declaration, and the signature of
 * the taxpayer or a person authorized to bind the taxpayer
 * (irs-7220-inst-2025::sec::part-ii::b01, ::b02). The taxpayer writes it; each
 * facility's form needs its own.
 */

import { pwaFacilitySlug } from "../../facts/index.js";
import type { DeclaredAttachment } from "../../requiredAttachments.js";
import type { Form7220FilingInfo } from "./filingInfo.js";

export const NO_ALTERATIONS_STATEMENT = "7220.no-alterations-statement";

export const form7220Attachments: ReadonlyArray<DeclaredAttachment<Form7220FilingInfo>> = [
  {
    id: NO_ALTERATIONS_STATEMENT,
    title:
      "Signed statement that no alterations or repairs were made to the facility in 2025 (Form 7220 line 10)",
    kind: "taxpayer_statement",
    source: "irs-7220-inst-2025::sec::part-ii::b01",
    requiredFor: (info) =>
      (info.form7220Copies ?? [])
        .filter((copy) => copy.noAlterationsStatement)
        .map((copy) => ({ instance: pwaFacilitySlug(copy.key), about: copy.description })),
  },
];
