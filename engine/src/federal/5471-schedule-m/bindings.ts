/*
 * Schedule M (Form 5471), one copy per Form 5471 of a Category 4 filer
 * (spec.ts). The header comes from the corporation's Form 5471 fact; the lines
 * from its Schedule M fact (facts/kinds/foreignCorporationTransactions.ts),
 * translated at one average rate (averageRate.ts) by lines.ts. The schedule
 * sends no amount to another form.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { filerName, filerSsn } from "../5471/printed.js";
import { scheduleMRate } from "./averageRate.js";
import type { Form5471ScheduleMCopy, Form5471ScheduleMFilingInfo } from "./filingInfo.js";
import {
  PAYMENTS_TOTAL_LINE,
  RECEIPTS_TOTAL_LINE,
  SCHEDULE_M_COLUMNS,
  SCHEDULE_M_ROWS,
  scheduleMLines,
  type ScheduleMColumn,
} from "./lines.js";
import type { Form5471ScheduleM } from "./types.js";

type Fn = BindingFn<Form5471ScheduleM, Form5471ScheduleMFilingInfo, keyof Form5471ScheduleM>;
type FormBindings = Partial<{
  [K in keyof Form5471ScheduleM]: BindingFn<Form5471ScheduleM, Form5471ScheduleMFilingInfo, K>;
}>;

function copyOf(info: Form5471ScheduleMFilingInfo): Form5471ScheduleMCopy | undefined {
  return info.form5471ScheduleM?.[info.form5471ScheduleMCopyIndex ?? 0];
}

/* A header field of the copy: blank with no copy. */
const fromCopy =
  (pick: (copy: Form5471ScheduleMCopy, info: Form5471ScheduleMFilingInfo) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/*
 * "Enter the relevant functional currency and the exchange rate used
 * throughout this schedule" (irs-5471-schm-face-2025::sec::face-page-1::b01):
 * the currency code and the rate by the divide-by convention, "CAD 1.3980".
 */
function currencyAndRate(copy: Form5471ScheduleMCopy) {
  const rate = scheduleMRate(copy.corporation.fact);
  return rate.ok ? `${rate.code} ${rate.printed}` : unsupported(rate.gap);
}

/*
 * One amount box: blank with no copy or no Schedule M fact (the fact key is a
 * missing input). With no rate the engine can apply, each box that holds an
 * amount is a gap, never a blank.
 */
const amountBox =
  (line: number, column: ScheduleMColumn): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    if (copy?.transactions === undefined) return undefined;
    if (copy.passThroughGap !== undefined) {
      const stated = scheduleMLines(copy.transactions, undefined)[line]?.[column];
      const isTotal = line === RECEIPTS_TOTAL_LINE || line === PAYMENTS_TOTAL_LINE;
      return stated !== undefined || isTotal ? unsupported(copy.passThroughGap) : undefined;
    }
    const rate = scheduleMRate(copy.corporation.fact);
    if (!rate.ok) {
      const stated = scheduleMLines(copy.transactions, undefined)[line]?.[column];
      return stated === undefined ? undefined : unsupported(rate.gap);
    }
    return scheduleMLines(copy.transactions, rate.rate)[line]?.[column];
  };

/* Lines 1 to 30 are on page 1, lines 31 to 34 on page 2. */
const LAST_LINE_OF_PAGE_1 = 30;
const fieldOf = (line: number, column: ScheduleMColumn) =>
  `${line <= LAST_LINE_OF_PAGE_1 ? 0 : 1}.line.${line}_col_${column}`;

function lineBindings(): Record<string, Fn> {
  const lines = [
    ...SCHEDULE_M_ROWS.map((row) => row.line),
    RECEIPTS_TOTAL_LINE,
    PAYMENTS_TOTAL_LINE,
  ];
  const out: Record<string, Fn> = {};
  for (const line of lines) {
    for (const { column } of SCHEDULE_M_COLUMNS)
      out[fieldOf(line, column)] = amountBox(line, column);
  }
  return out;
}

/* The name and identifying number of the person filing Form 5471 (Form 5471 item A), on both pages. */
const filerFields = (page: number): Record<string, Fn> => ({
  [`${page}.header.filer_name`]: fromCopy((copy, info) => filerName(copy.corporation, info)),
  [`${page}.header.filer_identifying_number`]: fromCopy((copy, info) =>
    filerSsn(copy.corporation, info),
  ),
});

export function register(): void {
  defineForm<Form5471ScheduleM, Form5471ScheduleMFilingInfo>("form-5471-schedule-m", {
    bindings: {
      ...filerFields(0),
      ...filerFields(1),
      "0.header.foreign_corporation_name": fromCopy((copy) => copy.corporation.fact.name),
      "0.header.foreign_corporation_ein": fromCopy((copy) => copy.corporation.fact.ein),
      // "Use the reference ID number shown on Form 5471, page 1, item 1b(2)" (irs-5471-inst-2025::sec::schedule-m::b01).
      "0.header.reference_id_number": fromCopy((copy) => copy.corporation.fact.referenceId),
      "0.header.functional_currency_exchange_rate": fromCopy(currencyAndRate),
      ...lineBindings(),
    } as FormBindings,
  });
}
