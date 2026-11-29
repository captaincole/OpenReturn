/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import type { ScheduleALine } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8978ScheduleAFilingInfo } from "./filingInfo.js";
import type { PrintedLine, ScheduleAPage } from "./pages.js";
import type { Form8978ScheduleA } from "./types.js";

type Value = number | string | boolean;
type Binding = (
  form: unknown,
  info: Form8978ScheduleAFilingInfo,
) => Value | Unsupported | undefined;
type Bindings = Partial<{
  [K in keyof Form8978ScheduleA]: BindingFn<Form8978ScheduleA, Form8978ScheduleAFilingInfo, K>;
}>;

const COLUMNS = ["a", "b", "c", "d"] as const;
const LINE_LETTERS = ["a", "b", "c", "d", "e", "f", "g"] as const;

/*
 * MANUAL EDIT: the schedule being printed (pages.ts; the copies entry in
 * spec.ts): one for each Form 8978, more when a part has more than seven
 * lines. A gap makes every line but the name and TIN unsupported.
 */
function pageLine(pick: (page: ScheduleAPage) => Value | undefined): Binding {
  return (_, info) => {
    const plan = info.form8978ScheduleA;
    if (plan === undefined) return undefined;
    if (plan.gap !== undefined) return unsupported(plan.gap);
    const page = plan.pages[info.form8978ScheduleAPageIndex ?? 0];
    return page === undefined ? undefined : pick(page);
  };
}

/*
 * MANUAL EDIT: the "Tax Year Ended" heading of a column used, as on Form
 * 8978: a calendar-year partner's year ends 12/31, and the year prints after
 * the "20" (irs-8978-inst-2025::sec::inconsistent-positions::b02: column (a)
 * "labelled 12/31/2023").
 */
const DECEMBER = "12";
const LAST_DAY = "31";
const CENTURY = 2000;
const HEADER_PARTS: ReadonlyArray<[stem: string, pick: (taxYear: number) => string]> = [
  ["0.header.tax_year_ended_month", () => DECEMBER],
  ["0.header.tax_year_ended_day", () => LAST_DAY],
  ["0.header.tax_year_ended_year", (taxYear) => String(taxYear - CENTURY).padStart(2, "0")],
];

const headerLine = (column: number, pick: (taxYear: number) => string): Binding =>
  pageLine((page) => {
    const taxYear = page.taxYears[column];
    return taxYear === undefined ? undefined : pick(taxYear);
  });

/* The field names of each part: its row line, its row name, and its total line. */
const PART_FIELDS: ReadonlyArray<[part: ScheduleALine, line: string, name: string, total: string]> =
  [
    ["income", "1", "income", "2_total_income_adjustments"],
    ["deductions", "3", "deduction", "4_total_deduction_adjustments"],
    ["credits", "5", "credit", "6_total_credit_adjustments"],
  ];

/* One printed line of a part, blank past the page's last line. */
const rowLine = (
  part: ScheduleALine,
  row: number,
  pick: (line: PrintedLine) => Value | undefined,
): Binding =>
  pageLine((page) => {
    const line = page.lines[part][row];
    return line === undefined ? undefined : pick(line);
  });

/*
 * MANUAL EDIT: lines 1a–1g, 3a–3g and 5a–5g: the Adjustments column, the
 * Tracking Number column and the amount in each column
 * (irs-8978-inst-2025::sec::specific-instructions-for-schedule-a::b01, b02; rows.ts).
 */
function partRowBindings(part: ScheduleALine, line: string, name: string) {
  return LINE_LETTERS.flatMap((letter, row) => {
    const stem = `0.line.${line}${letter}_${name}`;
    return [
      [`${stem}_adjustment`, rowLine(part, row, (printed) => printed.description)],
      [`${stem}_tracking_number`, rowLine(part, row, (printed) => printed.trackingNumber)],
      ...COLUMNS.map((column, index) => [
        `${stem}_col_${column}`,
        rowLine(part, row, (printed) => printed.amounts[index]),
      ]),
    ];
  });
}

/*
 * MANUAL EDIT: lines 2, 4 and 6 of each column used (pages.ts): the total of
 * the page's lines, 0 with none; blank while the column's year fact is missing.
 */
const totalLines = (part: ScheduleALine, total: string) =>
  COLUMNS.map((column, index) => [
    `0.line.${total}_col_${column}`,
    pageLine((page) => page.totals[index]?.[part]),
  ]);

const PART_BINDINGS = Object.fromEntries(
  PART_FIELDS.flatMap(([part, line, name, total]) => [
    ...partRowBindings(part, line, name),
    ...totalLines(part, total),
  ]),
) as Bindings;

const HEADER_BINDINGS = Object.fromEntries(
  COLUMNS.flatMap((letter, index) =>
    HEADER_PARTS.map(([stem, pick]) => [`${stem}_col_${letter}`, headerLine(index, pick)]),
  ),
) as Bindings;

export function register(): void {
  defineForm<Form8978ScheduleA, Form8978ScheduleAFilingInfo>("form-8978-schedule-a", {
    bindings: {
      "0.header.partner_name": (_, info) => namesOnReturn(info),
      "0.header.partner_tax_id_number": (_, info) => info.taxpayerSSN,
      /*
       * MANUAL EDIT: the same source box as its Form 8978: "Schedule A
       * adjustments related to an AAR filing are carried to a Form 8978 with
       * the 'AAR Filing' box checked" (irs-8978-inst-2025::sec::what-s-new::b01).
       */
      "0.header.source_bba_audit": pageLine((page) =>
        page.source === "bba_audit" ? true : undefined,
      ) as Bindings["0.header.source_bba_audit"],
      "0.header.source_aar_filing": pageLine((page) =>
        page.source === "aar" ? true : undefined,
      ) as Bindings["0.header.source_aar_filing"],
      ...HEADER_BINDINGS,
      ...PART_BINDINGS,
    },

    // The SSN widget keeps the dashes.
    formatters: {
      "0.header.partner_tax_id_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
