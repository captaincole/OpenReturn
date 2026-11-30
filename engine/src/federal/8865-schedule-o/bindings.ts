/*
 * Schedule O (Form 8865) rules: the header comes from the partnership's own
 * fact and the return; every other line comes from this copy's Schedule O
 * fact (plan.ts), once it has every answer it needs (answers.ts).
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { CONTENT_FIELDS } from "./fields.js";
import type { Form8865ScheduleOFilingInfo, ScheduleOCopy } from "./filingInfo.js";
import { contentValues, type Printed, type Values } from "./plan.js";
import type { Form8865ScheduleO } from "./types.js";

type Bindings = FormSpec<Form8865ScheduleO, Form8865ScheduleOFilingInfo>["bindings"];
type Binding = (form: unknown, info: Form8865ScheduleOFilingInfo) => Printed;

const copyOf = (info: Form8865ScheduleOFilingInfo): ScheduleOCopy | undefined =>
  info.form8865ScheduleOCopies?.[info.form8865ScheduleOCopyIndex ?? 0];

/* The content of a copy, figured once per copy. */
const valuesByCopy = new WeakMap<ScheduleOCopy, Values>();

function valuesOf(copy: ScheduleOCopy): Values | undefined {
  if (copy.answers === undefined || copy.missing.length > 0) return undefined;
  const known = valuesByCopy.get(copy);
  if (known) return known;
  const values = contentValues(copy.answers, copy.partnership);
  valuesByCopy.set(copy, values);
  return values;
}

/* A field of this copy: the form's gap makes it unsupported. */
const fromCopy =
  (pick: (copy: ScheduleOCopy, info: Form8865ScheduleOFilingInfo) => Printed): Binding =>
  (_, info) => {
    if (info.form8865ScheduleOGap) return unsupported(info.form8865ScheduleOGap);
    const copy = copyOf(info);
    return copy === undefined ? undefined : pick(copy, info);
  };

/* A content line: blank while the Schedule O fact or one of its answers is missing. */
const content = (id: string): Binding => fromCopy((copy) => valuesOf(copy)?.[id]);

/* "Name of transferor": the owner of the interest, as on Form 8865; on a joint return with no owner, both spouses. */
function transferorName(copy: ScheduleOCopy, info: Form8865ScheduleOFilingInfo) {
  const owner = copy.partnership.owner;
  if (owner === undefined) return namesOnReturn(info);
  const [first, last] =
    owner === "spouse"
      ? [info.spouseFirstName, info.spouseLastName]
      : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/* "For individuals, use a social security number" (irs-8865-inst-2025::sec::identifying-numbers-and-addresses::b01). */
const transferorSsn = (copy: ScheduleOCopy, info: Form8865ScheduleOFilingInfo) =>
  copy.partnership.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;

/* The partnership's name, EIN and reference ID come from its own fact, as on Form 8865 items G1 and G2. */
const header: Record<string, Binding> = {
  "0.header.name_of_transferor": fromCopy(transferorName),
  "0.header.filer_identifying_number": fromCopy(transferorSsn),
  "0.header.name_of_foreign_partnership": fromCopy((copy) => copy.partnership.name),
  "0.header.partnership_ein": fromCopy((copy) => copy.partnership.ein),
  // "Use the reference ID number shown on Form 8865, item G2(b)" (schedule-o-form-8865-transfer-of::b02).
  "0.header.reference_id_number": fromCopy((copy) => copy.partnership.referenceId),
};

const formatSsn = (value: unknown) => SSN.format(value as Parameters<typeof SSN.format>[0]);

export function register(): void {
  const bindings: Record<string, Binding> = {
    ...header,
    ...Object.fromEntries(CONTENT_FIELDS.map((id) => [id, content(id)])),
  };
  defineForm<Form8865ScheduleO, Form8865ScheduleOFilingInfo>("form-8865-schedule-o", {
    // The fields are listed in loops (fields.ts), so the record's keys are strings.
    bindings: bindings as Bindings,
    formatters: { "0.header.filer_identifying_number": formatSsn },
  });
}
