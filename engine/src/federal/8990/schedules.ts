/*
 * Schedule A (one row for each partnership, line 43; totals on line 44) and
 * Schedule B (one row for each S corporation, line 45; totals on line 46).
 * The rows come from the K-1s (passThrough/section163j.ts). A partner fills
 * Schedule A whether or not the partner is subject to the limit
 * (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b06);
 * Schedule B and line 44 columns (f) and (g) only when the taxpayer is
 * (::schedule-b-summary-of-s::b01; ::part-i::b04, ::b05).
 */

import type { FormSpec } from "../../defineForm.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { SCorporationRow } from "../passThrough/section163j.js";
import type { ScheduleEntry } from "./figures.js";
import type { Form8990FilingInfo } from "./filingInfo.js";
import {
  statementReason,
  treatedAsPaidUnknown,
  type PartnershipRow,
  type StatementColumn,
} from "./lines.js";
import { columnGap, treatedAsPaidGap, treatedAsPaidOpen } from "./statement.js";
import type { Form8990 } from "./types.js";

type Bindings = FormSpec<Form8990, Form8990FilingInfo>["bindings"];
type Binding = (form: unknown, info: Form8990FilingInfo) => unknown;

/* The rows the form prints: six partnerships, five S corporations. */
export const SCHEDULE_A_ROWS = 6;
export const SCHEDULE_B_ROWS = 5;

const MORE_ROWS = (count: number, kind: string, rows: number) =>
  `${count} ${kind} have section 163(j) amounts; the schedule has ${rows} rows, and the engine writes no continuation statement for the rest.`;

/* An amount the K-1 or last year's form gives: blank when 0. */
const given = (amount: number) => (amount === 0 ? undefined : roundDollars(amount));

/* A column the K-1 prints as STMT is a gap (law audit 8990-F19); the amount otherwise. */
const known =
  <Row extends { statementColumns?: StatementColumn[] }>(
    column: StatementColumn,
    amount: (entry: ScheduleEntry<Row>) => unknown,
  ) =>
  (entry: ScheduleEntry<Row>) =>
    columnGap([entry], column) ?? amount(entry);

/* Columns (h) and (i): blank while the exempt answer is open (8990-F7), a gap behind a STMT box. */
/* Columns (c) and (e) behind the partner's basis (8990-F30): blank while it waits, its gap, or the amount. */
const basisChecked =
  (amount: (entry: ScheduleEntry<PartnershipRow>) => unknown) =>
  (entry: ScheduleEntry<PartnershipRow>) => {
    const hold = entry.row.basisHold;
    if (hold === undefined) return amount(entry);
    return hold.kind === "waits" ? undefined : unsupported(hold.reason);
  };

const paid = (amount: (row: PartnershipRow) => number) =>
  basisChecked((entry: ScheduleEntry<PartnershipRow>) => {
    if (entry.row.exemptUnknown === true) return undefined;
    return treatedAsPaidUnknown(entry.row)
      ? unsupported(statementReason([entry.key]))
      : roundDollars(amount(entry.row));
  });

const PARTNERSHIP_COLUMNS: ReadonlyArray<
  [string, (entry: ScheduleEntry<PartnershipRow>) => unknown]
> = [
  ["name_col_a", (entry) => entry.name],
  ["ein_col_b", (entry) => entry.ein],
  [
    "current_excess_interest_expense_col_c",
    basisChecked(known("excessExpense", (entry) => given(entry.row.currentExcessExpense))),
  ],
  ["prior_excess_interest_carryforward_col_d", (entry) => given(entry.row.priorCarryforward)],
  [
    "total_excess_interest_expense_col_e",
    basisChecked(known("excessExpense", (entry) => roundDollars(entry.row.totalExcessExpense))),
  ],
  [
    "current_excess_taxable_income_col_f",
    known("excessTaxableIncome", (entry) => given(entry.row.excessTaxableIncome)),
  ],
  [
    "current_excess_interest_income_col_g",
    known("excessInterestIncome", (entry) => given(entry.row.excessInterestIncome)),
  ],
  ["excess_expense_treated_paid_col_h", paid((row) => row.treatedAsPaid)],
  ["excess_expense_carryforward_col_i", paid((row) => row.carryforward)],
];

const S_CORPORATION_COLUMNS: ReadonlyArray<
  [string, (entry: ScheduleEntry<SCorporationRow>) => unknown]
> = [
  ["name_col_a", (entry) => entry.name],
  ["ein_col_b", (entry) => entry.ein],
  [
    "current_excess_taxable_income_col_c",
    known("excessTaxableIncome", (entry) => given(entry.row.excessTaxableIncome)),
  ],
  [
    "current_excess_interest_income_col_d",
    known("excessInterestIncome", (entry) => given(entry.row.excessInterestIncome)),
  ],
];

const rowNumbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

/* Line 43, rows 1 to 6, in the order of the K-1 facts. */
function partnershipRows(): Array<[string, Binding]> {
  return rowNumbers(SCHEDULE_A_ROWS).flatMap((row) =>
    PARTNERSHIP_COLUMNS.map(([column, value]): [string, Binding] => [
      `2.line.43_partnership_row${row}_${column}`,
      (_, info) => {
        const entry = info.form8990?.scheduleA[row - 1];
        return entry === undefined ? undefined : value(entry);
      },
    ]),
  );
}

/* Line 45, rows 1 to 5: only a taxpayer subject to the limit fills Schedule B. */
function sCorporationRows(): Array<[string, Binding]> {
  return rowNumbers(SCHEDULE_B_ROWS).flatMap((row) =>
    S_CORPORATION_COLUMNS.map(([column, value]): [string, Binding] => [
      `2.line.45_s_corp_row${row}_${column}`,
      (_, info) => {
        const entry = info.form8990?.small === false ? info.form8990.scheduleB[row - 1] : undefined;
        return entry === undefined ? undefined : value(entry);
      },
    ]),
  );
}

/* A total of one column, or the gap when the rows do not fit the schedule. */
function total<Row>(
  entries: ReadonlyArray<ScheduleEntry<Row>> | undefined,
  rows: number,
  kind: string,
  amount: (row: Row) => number,
  unknown: (entries: ReadonlyArray<ScheduleEntry<Row>>) => Unsupported | undefined,
) {
  if (entries === undefined || entries.length === 0) return undefined;
  if (entries.length > rows) return unsupported(MORE_ROWS(entries.length, kind, rows));
  const statement = unknown(entries);
  if (statement) return statement;
  return roundDollars(sum(...entries.map((entry) => amount(entry.row))));
}

const subject = (info: Form8990FilingInfo) => info.form8990?.small === false;

/* Lines 44 and 46. */
function totals(): Array<[string, Binding]> {
  const partnerships = (
    info: Form8990FilingInfo,
    amount: (row: PartnershipRow) => number,
    unknown: (entries: ReadonlyArray<ScheduleEntry<PartnershipRow>>) => Unsupported | undefined,
  ) => total(info.form8990?.scheduleA, SCHEDULE_A_ROWS, "partnerships", amount, unknown);
  const sCorporations = (
    info: Form8990FilingInfo,
    amount: (row: SCorporationRow) => number,
    column: StatementColumn,
  ) =>
    subject(info)
      ? total(info.form8990?.scheduleB, SCHEDULE_B_ROWS, "S corporations", amount, (entries) =>
          columnGap(entries, column),
        )
      : undefined;
  const ofColumn =
    (column: StatementColumn) => (entries: ReadonlyArray<ScheduleEntry<PartnershipRow>>) =>
      columnGap(entries, column);
  return [
    // part-i::b04: "If the partner is subject to the section 163(j) limitation, add the amounts ... column (f)".
    [
      "2.line.44_partnership_total_current_excess_taxable_income_col_f",
      (_, info) =>
        subject(info)
          ? partnerships(info, (row) => row.excessTaxableIncome, ofColumn("excessTaxableIncome"))
          : undefined,
    ],
    // part-i::b05: column (g), for the partners subject to the limitation.
    [
      "2.line.44_partnership_total_current_excess_interest_income_col_g",
      (_, info) =>
        subject(info)
          ? partnerships(info, (row) => row.excessInterestIncome, ofColumn("excessInterestIncome"))
          : undefined,
    ],
    // part-i::b05: column (h), to line 3 (subject) or line 30 (not subject).
    [
      "2.line.44_partnership_total_excess_expense_treated_paid_col_h",
      (_, info) =>
        treatedAsPaidOpen(info.form8990)
          ? undefined
          : partnerships(
              info,
              (row) => row.treatedAsPaid,
              () => treatedAsPaidGap(info.form8990),
            ),
    ],
    // schedule-b-summary-of-s::b01: line 46 columns (c) and (d).
    [
      "2.line.46_s_corp_total_current_excess_taxable_income_col_c",
      (_, info) => sCorporations(info, (row) => row.excessTaxableIncome, "excessTaxableIncome"),
    ],
    [
      "2.line.46_s_corp_total_current_excess_interest_income_col_d",
      (_, info) => sCorporations(info, (row) => row.excessInterestIncome, "excessInterestIncome"),
    ],
  ];
}

export function scheduleBindings(): Bindings {
  return Object.fromEntries([...partnershipRows(), ...sCorporationRows(), ...totals()]) as Bindings;
}
