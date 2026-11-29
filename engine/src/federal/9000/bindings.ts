/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { Form9000FilingInfo } from "./filingInfo.js";
import { line1Boxes, type Line1Boxes, type MediaFiler } from "./lines.js";
import type { Form9000 } from "./types.js";

type TextFn = BindingFn<Form9000, Form9000FilingInfo, "0.header.ssn">;
type BoxFn = BindingFn<Form9000, Form9000FilingInfo, "0.line.1_format_02_braille">;

const UNKNOWN_FORMAT = unsupported(
  "The stated format is not one of the six line 1 boxes (irs-9000-form-2025::sec::line-1::b01).",
);

/* The person this copy is for (renderCopies sets the index). */
export function filerOf(info: Form9000FilingInfo): MediaFiler | undefined {
  return info.form9000Filers?.[info.form9000CopyIndex ?? 0];
}

/*
 * MANUAL EDIT: the name "exactly as it appears on your tax return", one form for
 * each spouse who elects (irs-9000-form-2025::sec::department-of-the-treasury::b01):
 * the electing person's own name.
 */
function personName(info: Form9000FilingInfo): string | undefined {
  const owner = filerOf(info)?.owner;
  if (owner === undefined) return undefined;
  const [first, last] =
    owner === "spouse"
      ? [info.spouseFirstName, info.spouseLastName]
      : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/* MANUAL EDIT: the SSN "should match the SSN listed on your tax return" (::social-security-number-ssn::b01). */
const personSsn: TextFn = (_, info) => {
  const owner = filerOf(info)?.owner;
  if (owner === undefined) return undefined;
  return owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
};

/* MANUAL EDIT: one line 1 box; blank with no copy, a gap for a format with no box. */
const box =
  (pick: keyof Line1Boxes): BoxFn =>
  (_, info) => {
    const filer = filerOf(info);
    if (filer === undefined) return undefined;
    return filer.format === undefined ? UNKNOWN_FORMAT : line1Boxes(filer.format)[pick];
  };

/*
 * MANUAL EDIT: "Complete this section only if you are filing Form 9000 by itself
 * and not with your tax return" (irs-9000-form-2025::sec::social-security-number-ssn::b01).
 * The engine attaches the form to the return, so the address stays blank.
 */
const FILED_WITH_RETURN = (): undefined => undefined;

export function register(): void {
  defineForm<Form9000, Form9000FilingInfo>("form-9000", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => personName(info),
      "0.header.ssn": personSsn,
      "0.header.street_address": FILED_WITH_RETURN,
      "0.header.apt_number": FILED_WITH_RETURN,
      "0.header.city_state_zip": FILED_WITH_RETURN,
      "0.header.foreign_country_name": FILED_WITH_RETURN,
      "0.header.foreign_province_state_county": FILED_WITH_RETURN,
      "0.header.foreign_postal_code": FILED_WITH_RETURN,
      "0.line.1_format_00_standard_print": box("standardPrint"),
      "0.line.1_format_01_large_print": box("largePrint"),
      "0.line.1_format_02_braille": box("braille"),
      "0.line.1_format_03_audio_mp3": box("audioMp3"),
      "0.line.1_format_04_plain_text": box("plainText"),
      "0.line.1_format_05_braille_ready": box("brailleReadyFile"),
    },

    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
