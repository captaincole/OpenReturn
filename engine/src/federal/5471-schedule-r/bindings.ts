/*
 * Schedule R (Form 5471), one page per 24 rows of each corporation whose
 * Form 5471 completes it (spec.ts copies, distributions.ts). The header comes
 * from the corporation's Form 5471 fact; the rows from its Schedule R fact.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { filerName, filerSsn } from "../5471/printed.js";
import type { ScheduleRPage } from "./distributions.js";
import type { Form5471ScheduleRFilingInfo } from "./filingInfo.js";
import { partsGapReason, ROWS_PER_PAGE, type ScheduleRRow } from "./lines.js";
import type { Form5471ScheduleR } from "./types.js";

type Fn = BindingFn<Form5471ScheduleR, Form5471ScheduleRFilingInfo, keyof Form5471ScheduleR>;
type Bindings = Partial<{
  [K in keyof Form5471ScheduleR]: BindingFn<Form5471ScheduleR, Form5471ScheduleRFilingInfo, K>;
}>;

const pageOf = (info: Form5471ScheduleRFilingInfo): ScheduleRPage | undefined =>
  info.form5471ScheduleR?.pages[info.form5471ScheduleRPageIndex ?? 0];

/* A header field of the page: blank with no page. */
const fromPage =
  (pick: (page: ScheduleRPage, info: Form5471ScheduleRFilingInfo) => unknown): Fn =>
  (_, info) => {
    const page = pageOf(info);
    return page === undefined ? undefined : (pick(page, info) as never);
  };

/*
 * The header (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b01):
 * the person named in the categories of filers, and "If applicable, use the
 * reference ID number shown on Form 5471, page 1, item 1b(2)."
 */
const headerBindings: Record<string, Fn> = {
  "0.header.filer_name": fromPage((page, info) => filerName(page.corporation, info)),
  "0.header.filer_identifying_number": fromPage((page, info) => filerSsn(page.corporation, info)),
  "0.header.foreign_corporation_name": fromPage((page) => page.corporation.fact.name),
  "0.header.foreign_corporation_ein": fromPage((page) => page.corporation.fact.ein),
  "0.header.reference_id_number": fromPage((page) => page.corporation.fact.referenceId),
};

const NONCASH_GAP =
  "A noncash distribution needs an attached statement of the property's tax bases and FMVs (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b02); the engine does not write it.";

const partsGap = (difference: NonNullable<ScheduleRRow["partsDifference"]>) =>
  unsupported(partsGapReason(difference));

/* Column (a): a gap for a noncash row, and for a distribution stated with no parts. */
function describeRow(row: ScheduleRRow) {
  if (row.noncash) return unsupported(NONCASH_GAP);
  if (row.description === undefined && row.partsDifference) return partsGap(row.partsDifference);
  return row.description;
}

/* A row's column: blank when the page has no row there. */
const fromRow =
  (line: number, pick: (row: ScheduleRRow) => unknown): Fn =>
  (_, info) => {
    const row = pageOf(info)?.rows?.[line - 1];
    return row === undefined ? undefined : (pick(row) as never);
  };

/*
 * DECISION (2026-11-29, by the author, 5471-schedule-r-1): the rows are every
 * distribution the corporation made, to all its shareholders, not only the
 * filer's. Column (c) speaks of "any money paid to the shareholder"
 * (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b02) and the
 * note puts column (d) also on the shareholder's own Schedule P (::b04); but
 * the description says "taxable or nontaxable to shareholders" (::b01), and
 * "The total of all amounts entered in column (d) of Schedule R (Form 5471),
 * must equal the amount on line 9, column (f), of the Schedule J" (::line-9-3::b01),
 * which reports the corporation's own E&P. The engine follows the Schedule J
 * rule, because a total that must equal the corporation's E&P account can only
 * come from the corporation's distributions, and the regulation asks for "the
 * amount of the corporation's ... Distributions" (cfr-26-2025::sec::s1.6038-2::f-10).
 */
function lineBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (let line = 1; line <= ROWS_PER_PAGE; line++) {
    // Column (a): cash or noncash, taxable or nontaxable, and the code section (::b01).
    out[`0.line.${line}_col_a`] = fromRow(line, describeRow);
    // Column (b): MM-DD-YYYY (::b02).
    out[`0.line.${line}_col_b`] = fromRow(line, (row) => row.date);
    // Column (c): money plus FMV, less liabilities, split by part (::b02, ::b03).
    out[`0.line.${line}_col_c`] = fromRow(line, (row) =>
      row.partsDifference ? partsGap(row.partsDifference) : row.amount,
    );
    // Column (d): the part out of E&P (::b03).
    out[`0.line.${line}_col_d`] = fromRow(line, (row) =>
      row.partsDifference ? partsGap(row.partsDifference) : row.earningsAndProfits,
    );
  }
  return out;
}

export function register(): void {
  defineForm<Form5471ScheduleR, Form5471ScheduleRFilingInfo>("form-5471-schedule-r", {
    // Each part keys its rules by field; the keys are the catalog's.
    bindings: { ...headerBindings, ...lineBindings() } as Bindings,
  });
}
