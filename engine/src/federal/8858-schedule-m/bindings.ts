/*
 * Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:.
 * MANUAL EDIT: written by hand. One copy for each entity that needs Schedule
 * M (copies.ts). The header comes from the entity's own fact (Form 8858); the
 * amounts are the Schedule M answer, translated and added in lines.ts.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import type { ScheduleMColumn } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { ScheduleMCopy } from "./copies.js";
import type { Form8858ScheduleMFilingInfo } from "./filingInfo.js";
import { COLUMNS, FORM_LINES } from "./lines.js";
import { COLUMNS_OF_SET, type ColumnSet } from "./scope.js";
import type { Form8858ScheduleM } from "./types.js";

type Info = Form8858ScheduleMFilingInfo;
type Bindings = Partial<{ [K in keyof Form8858ScheduleM]: BindingFn<Form8858ScheduleM, Info, K> }>;
type Value = string | number | boolean | undefined;
type LineFn = (form: unknown, info: Info) => Value | Unsupported;

/* The copy this print shows, or the whole-form gap. */
function copyOf(info: Info): ScheduleMCopy | Unsupported | undefined {
  if (info.form8858ScheduleMGap !== undefined) return unsupported(info.form8858ScheduleMGap);
  return info.form8858ScheduleMCopies?.[info.form8858ScheduleMCopyIndex ?? 0];
}

/* A field of this copy: blank with no copy, unsupported with a whole-form gap. */
const onCopy =
  (pick: (copy: ScheduleMCopy, info: Info) => Value | Unsupported): LineFn =>
  (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined || "reason" in copy) return copy;
    return pick(copy, info);
  };

/* The filer: the spouse who owns the entity on a joint return, else the taxpayer (as on Form 8858). */
const ownedBySpouse = (copy: ScheduleMCopy) => copy.entity.owner === "spouse";

function filerName(copy: ScheduleMCopy, info: Info): string | undefined {
  const [first, last] = ownedBySpouse(copy)
    ? [info.spouseFirstName, info.spouseLastName]
    : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/* "The identifying number of an individual is their social security number" (irs-8858-inst-2025::sec::identifying-numbers::b01). */
function filerNumber(copy: ScheduleMCopy, info: Info): string | undefined {
  const number = ownedBySpouse(copy) ? info.spouseSSN : info.taxpayerSSN;
  return number === undefined ? undefined : SSN.format(number);
}

/* The tax owner: the filer for a U.S. tax owner, else the CFC or CFP of Form 8858 line 3. */
function taxOwnerName(copy: ScheduleMCopy, info: Info): string | undefined {
  const owner = copy.entity.taxOwner;
  return owner.kind === "filer" ? filerName(copy, info) : owner.party.nameAndAddress;
}

function taxOwnerNumber(copy: ScheduleMCopy, info: Info): string | undefined {
  const owner = copy.entity.taxOwner;
  return owner.kind === "filer" ? filerNumber(copy, info) : owner.party.usIdentifyingNumber;
}

/*
 * "Enter the relevant functional currency and the exchange rate used
 * throughout this schedule" (irs-8858-schm-face-2025::sec::face-page-1::b02),
 * by the "divide-by convention" (irs-8858-inst-2025::sec::schedule-m-form::b01).
 */
function currencyAndRate(copy: ScheduleMCopy): Value | Unsupported {
  if (!copy.rate.ok) return unsupported(copy.rate.gap);
  return `${copy.entity.functionalCurrency} ${copy.rate.printed}`;
}

/* "Check the box that identifies the status of the tax owner" (face-page-1::b02). */
const setBox = (set: ColumnSet): LineFn =>
  onCopy((copy) => (copy.columnSet === set ? true : undefined));

const header: Bindings = {
  "0.header.1_filer_name": onCopy(filerName),
  "0.header.2_filer_identifying_number": onCopy(filerNumber),
  "0.header.3_fde_fb_name": onCopy((copy) => copy.entity.nameAndAddress),
  "0.header.4_fde_fb_us_identifying_number": onCopy((copy) => copy.entity.ein),
  // schedule-m-form::b01: "A reference ID number ... is required if no EIN is provided"; b02: both are permitted.
  "0.header.5_fde_fb_reference_id": onCopy((copy) => copy.entity.referenceId),
  "0.header.6_tax_owner_name": onCopy(taxOwnerName),
  "0.header.7_tax_owner_us_identifying_number": onCopy(taxOwnerNumber),
  "0.header.8_functional_currency_exchange_rate": onCopy(currencyAndRate),
  "0.header.column_set_controlled_foreign_partnership": setBox("controlled_foreign_partnership"),
  "0.header.column_set_controlled_foreign_corporation": setBox("controlled_foreign_corporation"),
  "0.header.column_set_us_tax_owner": setBox("us_tax_owner"),
} as Bindings;

/*
 * One cell of lines 1 to 21. A column outside the tax owner's set is blank
 * (shaded, or a U.S. tax owner's column (b): schedule-m-form::b04); a copy
 * whose answer waits is blank; with no rate, the cell is the rate's gap.
 */
const cell = (line: number, column: ScheduleMColumn): LineFn =>
  onCopy((copy) => {
    if (!COLUMNS_OF_SET[copy.columnSet].includes(column)) return undefined;
    if (copy.columns === undefined) return undefined;
    if (!copy.rate.ok) return unsupported(copy.rate.gap);
    return copy.columns[column]?.[line];
  });

const cells: Bindings = Object.fromEntries(
  FORM_LINES.flatMap((line) =>
    COLUMNS.map((column) => [`0.line.${line}_col_${column}`, cell(line, column)]),
  ),
) as Bindings;

export function register(): void {
  defineForm<Form8858ScheduleM, Info>("form-8858-schedule-m", {
    bindings: { ...header, ...cells },
  });
}
