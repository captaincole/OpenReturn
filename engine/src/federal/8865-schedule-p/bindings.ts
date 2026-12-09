/*
 * Schedule P (Form 8865) rules: each copy prints one foreign partnership whose
 * filer is a Category 4 filer (resolveInfo.ts builds the copies, lines.ts the
 * rows). The header comes from the partnership's Form 8865 fact; Parts I to IV
 * from its Schedule P fact. Nothing here reaches another form.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { namesOnReturn } from "../returnNames.js";
import type {
  Form8865SchedulePCopy,
  Form8865SchedulePFilingInfo,
  Form8865SchedulePGapCopy,
} from "./filingInfo.js";
import {
  PART_IV_LINES,
  ROWS_PER_PART,
  type PrintedRow,
  type PrintedTable,
  type SchedulePPrinted,
} from "./lines.js";
import type { Form8865ScheduleP } from "./types.js";

type Value = string | number | Unsupported | undefined;
type Binding = (form: unknown, info: Form8865SchedulePFilingInfo) => Value;
type Copy = Form8865SchedulePCopy | Form8865SchedulePGapCopy;

const isGapCopy = (copy: Copy): copy is Form8865SchedulePGapCopy => "gap" in copy;

/* A field of this copy; the form's gap, or a copy that cannot print, makes it unsupported. */
function fromCopy(
  pick: (copy: Form8865SchedulePCopy, info: Form8865SchedulePFilingInfo) => Value,
): Binding {
  return (_, info) => {
    if (info.form8865SchedulePGap) return unsupported(info.form8865SchedulePGap);
    const copy = info.form8865SchedulePCopies?.[info.form8865SchedulePCopyIndex ?? 0];
    if (copy === undefined) return undefined;
    return isGapCopy(copy) ? unsupported(copy.gap) : pick(copy, info);
  };
}

/* The filer: the owner of the interest; on a joint return with no owner, both spouses (as Form 8865's header). */
function filerName(
  copy: Form8865SchedulePCopy,
  info: Form8865SchedulePFilingInfo,
): string | undefined {
  const owner = copy.partnership.owner;
  const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
  const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
  if (owner === undefined) return namesOnReturn(info);
  return first && last ? `${first} ${last}` : undefined;
}

/* "For individuals, use a social security number" (irs-8865-inst-2025::sec::identifying-numbers-and-addresses::b01). */
const filerId = (copy: Form8865SchedulePCopy, info: Form8865SchedulePFilingInfo) =>
  copy.partnership.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;

const header: Record<string, Binding> = {
  "0.header.1_filer_name": fromCopy(filerName),
  "0.header.2_filer_identification_number": fromCopy(filerId),
  "0.header.3_foreign_partnership_name": fromCopy((copy) => copy.partnership.name),
  "0.header.4_foreign_partnership_ein": fromCopy((copy) => copy.partnership.ein),
  // "Use the reference ID number shown on Form 8865, item G2(b)" (acquisitions-dispositions-and::b01).
  "0.header.5_reference_id_number": fromCopy((copy) => copy.partnership.referenceId),
};

/* One cell of a table: blank while the fact waits or the row is empty; the last row names an overflow. */
function cellOf<Row>(
  table: (printed: SchedulePPrinted) => PrintedTable<Row>,
  index: number,
  capacity: number,
  pick: (row: Row) => Value,
): Binding {
  return fromCopy((copy) => {
    if (copy.printed === undefined) return undefined;
    const { rows, overflowGap } = table(copy.printed);
    if (overflowGap !== undefined && index === capacity - 1) return unsupported(overflowGap);
    const row = rows[index];
    return row === undefined ? undefined : pick(row);
  });
}

const guarded =
  (pick: (row: PrintedRow) => Value) =>
  (row: PrintedRow): Value =>
    row.rowGap === undefined ? pick(row) : unsupported(row.rowGap);

const COLUMNS: Record<string, (row: PrintedRow) => Value> = {
  a: guarded((row) => row.a),
  b: guarded((row) => row.b),
  c: guarded((row) => ("gap" in row.c ? unsupported(row.c.gap) : row.c.dollars)),
  d: guarded((row) => row.d),
  e: guarded((row) => row.e),
  f: guarded((row) => row.f),
};

/* Parts I to III: 3 rows of columns (a) to (f) each (part-i-5, part-ii-5, part-iii-4). */
function partRows(part: 1 | 2 | 3): Record<string, Binding> {
  const table = (printed: SchedulePPrinted) =>
    part === 1 ? printed.part1 : part === 2 ? printed.part2 : printed.part3;
  const rows = Array.from({ length: ROWS_PER_PART }, (_, index) => index);
  return Object.fromEntries(
    rows.flatMap((index) =>
      Object.entries(COLUMNS).map(([column, pick]) => [
        `0.part${part}.row_${index + 1}_col_${column}`,
        cellOf(table, index, ROWS_PER_PART, pick),
      ]),
    ),
  );
}

/* Part IV: one line of supplemental information each (part-iv-3::b01). */
const partIV: Record<string, Binding> = Object.fromEntries(
  Array.from({ length: PART_IV_LINES }, (_, index) => [
    `0.part4.row_${index + 1}`,
    cellOf(
      (printed) => printed.part4,
      index,
      PART_IV_LINES,
      (line: string) => line,
    ),
  ]),
);

/* The bindings are built by helpers, so the record's keys are strings. */
type SchedulePBindings = FormSpec<Form8865ScheduleP, Form8865SchedulePFilingInfo>["bindings"];

export function register(): void {
  defineForm<Form8865ScheduleP, Form8865SchedulePFilingInfo>("form-8865-schedule-p", {
    bindings: {
      ...header,
      ...partRows(1),
      ...partRows(2),
      ...partRows(3),
      ...partIV,
    } as SchedulePBindings,
  });
}
