/*
 * Form 926 rules: the header comes from the return; every content line comes
 * from this copy's transfer (plan.ts), once the transfer has every answer it
 * needs (answers.ts). The lines about a corporate transferor stay blank
 * (fields.ts).
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { completeTransferOf } from "./answers.js";
import { BLANK_FOR_AN_INDIVIDUAL, CONTENT_FIELDS, HEADER_FIELDS } from "./fields.js";
import type { Form926Copy, Form926FilingInfo } from "./filingInfo.js";
import { contentValues, type Printed, type Values } from "./plan.js";
import type { Form926 } from "./types.js";

type Bindings = FormSpec<Form926, Form926FilingInfo>["bindings"];
type Binding = (form: unknown, info: Form926FilingInfo) => Printed;

const copyOf = (info: Form926FilingInfo): Form926Copy | undefined =>
  info.form926Copies?.[info.form926CopyIndex ?? 0];

/* The content of a copy, figured once per copy. */
const valuesByCopy = new WeakMap<Form926Copy, Values>();

function valuesOf(copy: Form926Copy): Values | undefined {
  if (copy.answers === undefined || copy.missing.length > 0) return undefined;
  const known = valuesByCopy.get(copy);
  if (known) return known;
  const values = contentValues(
    completeTransferOf(copy.answers),
    copy.gainRecognitionAgreementKeys.length > 0,
  );
  valuesByCopy.set(copy, values);
  return values;
}

/* A content line: a gap when the copy has no transfer to print, blank while an answer is missing. */
const content =
  (id: string): Binding =>
  (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    if (copy.gap) return unsupported(copy.gap);
    return valuesOf(copy)?.[id];
  };

/*
 * "Name of transferor" and "Identifying number": "The identifying number of
 * an individual is his or her social security number" (part-i-u-s-transferor::b01).
 * A joint Form 926 names both spouses and takes the first SSN on the return
 * (QUESTIONS.md, "A joint Form 926").
 */
function transferorName(info: Form926FilingInfo): string | undefined {
  const owner = copyOf(info)?.owner;
  if (owner === "joint") return namesOnReturn(info);
  const [first, last] =
    owner === "spouse"
      ? [info.spouseFirstName, info.spouseLastName]
      : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

const transferorSsn = (info: Form926FilingInfo) =>
  copyOf(info)?.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;

const header: Record<string, Binding> = {
  "0.header.name_of_transferor": (_, info) => (copyOf(info) ? transferorName(info) : undefined),
  "0.header.identifying_number": (_, info) => (copyOf(info) ? transferorSsn(info) : undefined),
};

/* Blank: the filer is an individual, not a corporation (fields.ts). */
const blank: Binding = () => undefined;

const formatSsn = (value: unknown) => SSN.format(value as Parameters<typeof SSN.format>[0]);

export function register(): void {
  const bindings: Record<string, Binding> = {
    ...Object.fromEntries(HEADER_FIELDS.map((id) => [id, header[id]])),
    ...Object.fromEntries(BLANK_FOR_AN_INDIVIDUAL.map((id) => [id, blank])),
    ...Object.fromEntries(CONTENT_FIELDS.map((id) => [id, content(id)])),
  };
  defineForm<Form926, Form926FilingInfo>("form-926", {
    // The fields are listed in loops (fields.ts), so the record's keys are strings.
    bindings: bindings as Bindings,
    formatters: { "0.header.identifying_number": formatSsn },
  });
}
