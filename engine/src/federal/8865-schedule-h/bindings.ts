/*
 * Schedule H (Form 8865) rules: each copy prints one partnership's events
 * (resolveInfo.ts builds the copies, copy.ts lays out the rows, lines.ts holds
 * the arithmetic). Nothing here reaches another form.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { namesOnReturn } from "../returnNames.js";
import type { ScheduleHCopy, ScheduleHGapCopy } from "./copy.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";
import { ROWS_PER_PART, SUPPLEMENTAL_ROWS } from "./lines.js";
import type { Form8865ScheduleH } from "./types.js";

type Value = string | number | boolean | Unsupported | undefined;
type Binding = (form: unknown, info: Form8865ScheduleHFilingInfo) => Value;
type Bindings = FormSpec<Form8865ScheduleH, Form8865ScheduleHFilingInfo>["bindings"];

const isGapCopy = (copy: ScheduleHCopy | ScheduleHGapCopy): copy is ScheduleHGapCopy =>
  "gap" in copy;

/* A field of this copy; the form's gap, or a fact that lacks an answer, makes it unsupported. */
function fromCopy(
  pick: (copy: ScheduleHCopy, info: Form8865ScheduleHFilingInfo) => Value,
): Binding {
  return (_, info) => {
    if (info.form8865ScheduleHGap) return unsupported(info.form8865ScheduleHGap);
    const copy = info.form8865ScheduleHCopies?.[info.form8865ScheduleHCopyIndex ?? 0];
    if (copy === undefined) return undefined;
    return isGapCopy(copy) ? unsupported(copy.gap) : pick(copy, info);
  };
}

/* A checked box prints; an unchecked one is blank. */
const checked = (answer: boolean | undefined): true | undefined =>
  answer === true ? true : undefined;

/* The filer: the owner of the interest (the partnership's fact); on a joint return with no owner, both spouses. */
function filerName(copy: ScheduleHCopy, info: Form8865ScheduleHFilingInfo): string | undefined {
  const owner = copy.partnership?.owner;
  const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
  const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
  if (owner === undefined) return namesOnReturn(info);
  return first && last ? `${first} ${last}` : undefined;
}

/* "For individuals, use a social security number" (irs-8865-inst-2025::sec::identifying-numbers-and-addresses::b01). */
const filerId = (copy: ScheduleHCopy, info: Form8865ScheduleHFilingInfo) =>
  copy.partnership?.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;

const header: Record<string, Binding> = {
  "0.header.name_of_filer": fromCopy(filerName),
  "0.header.filer_identifying_number": fromCopy(filerId),
  // The partnership's own fact: G1, G2(a), G2(b) of its Form 8865 (item-g2-b::b02: the reference ID is used on its schedules too).
  "0.header.partnership_name": fromCopy((copy) => copy.partnership?.name),
  "0.header.partnership_ein": fromCopy((copy) => copy.partnership?.ein),
  "0.header.reference_id_number": fromCopy((copy) => copy.partnership?.referenceId),
  // A successor section 721(c) partnership: "a partnership becomes the successor section 721(c) partnership" (part-iii-2::b02).
  "0.header.successor_partnership": fromCopy((copy) => checked(copy.successorPartnership)),
  /*
   * "In certain successor events, a domestic corporation becomes the successor U.S. transferor" (part-iii-2::b02;
   * cfr-26-2025::sec::s1.721(c)-5::c-2, ::c-3): an individual filer never is one.
   */
  "0.header.successor_us_transferor": fromCopy(() => undefined),
  /*
   * Filing Year (irs-8865-inst-2025::sec::filing-year::b01): a gain deferral contribution this year; one in a prior
   * year whose property the method still covers. "If the tax year is both ... both boxes should be checked."
   */
  "0.header.filing_year_tax_year_of_contribution": fromCopy((copy) =>
    checked(copy.partnership?.gainDeferral?.contributionThisYear),
  ),
  "0.header.filing_year_annual_reporting": fromCopy((copy) =>
    checked(copy.partnership?.gainDeferral?.methodAppliedThisYear),
  ),
  // The filer, or the partnership it reports for as the U.S. transferor (who-must-file::b02; 1.721(c)-6(c)(2)).
  "0.header.us_transferor_name": fromCopy(
    (copy, info) => copy.treatedAsTransferor ?? filerName(copy, info),
  ),
};

/*
 * One row of a part on the face; a row past the third is written in Part VI
 * (copy.ts). A row whose property no Schedule G property matches is a gap in
 * every column.
 */
function rowBindings<Row extends { gap?: string }>(
  part: string,
  rows: (copy: ScheduleHCopy) => Row[],
  columns: Record<string, (row: Row) => Value>,
): Record<string, Binding> {
  const entries = Array.from({ length: ROWS_PER_PART }, (_, index) =>
    Object.entries(columns).map(([column, pick]) => [
      `0.${part}.row_${index + 1}_col_${column}`,
      fromCopy((copy) => {
        const row = rows(copy)[index];
        if (row === undefined) return undefined;
        return row.gap === undefined ? pick(row) : unsupported(row.gap);
      }),
    ]),
  );
  return Object.fromEntries(entries.flat());
}

const partI = rowBindings("part1", (copy) => copy.partI, {
  a: (row) => row.scheduleGLine,
  b: (row) => row.description,
  c: (row) => row.date,
  d: (row) => row.gain,
  e: (row) => row.basisAdjustment,
  f: (row) => checked(row.partial),
});

const partII = rowBindings("part2", (copy) => copy.partII, {
  a: (row) => row.scheduleGLine,
  b: (row) => row.description,
  c: (row) => row.date,
});

const partIII = rowBindings("part3", (copy) => copy.partIII, {
  a: (row) => row.scheduleGLine,
  b: (row) => row.description,
  c: (row) => row.date,
  d: (row) => row.successor,
});

const partIV = rowBindings("part4", (copy) => copy.partIV, {
  a: (row) => row.description,
  b: (row) => row.date,
  c: (row) => row.disposed,
  d: (row) => row.retained,
  e: (row) => row.retainedGain,
});

const partV = rowBindings("part5", (copy) => copy.partV, {
  a: (row) => row.scheduleGLine,
  b: (row) => row.description,
  c: (row) => row.date,
  d: (row) => row.gain,
  e: (row) => row.transferee,
});

/*
 * Part VI: the rows of Parts I to V that do not fit, Part IV's supporting
 * schedule, then the stated information (irs-8865-inst-2025::sec::part-vi-2::b01).
 * With more entries than its three rows, the last row is a gap: the rest need
 * an attached statement, which the engine does not write.
 */
function supplementalRow(index: number): Binding {
  return fromCopy((copy) => {
    const entries = copy.supplemental;
    const last = index === SUPPLEMENTAL_ROWS - 1;
    if (last && entries.length > SUPPLEMENTAL_ROWS) {
      return unsupported(
        `Part VI has ${entries.length} entries; the form prints ${SUPPLEMENTAL_ROWS} rows, and the rest ` +
          "go on an attached statement, which the engine does not write.",
      );
    }
    return entries[index];
  });
}

const partVI: Record<string, Binding> = Object.fromEntries(
  Array.from({ length: SUPPLEMENTAL_ROWS }, (_, index) => [
    `0.part6.row_${index + 1}_supplemental_information`,
    supplementalRow(index),
  ]),
);

export function register(): void {
  defineForm<Form8865ScheduleH, Form8865ScheduleHFilingInfo>("form-8865-schedule-h", {
    bindings: {
      ...header,
      ...partI,
      ...partII,
      ...partIII,
      ...partIV,
      ...partV,
      ...partVI,
    } as Bindings,
  });
}
