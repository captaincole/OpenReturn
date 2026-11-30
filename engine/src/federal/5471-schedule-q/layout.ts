/*
 * The layout of Schedule Q (Form 5471) as data: its lines, the columns each
 * kind of row prints (the white cells of irs-5471-schq-face-2025, pages 1 to
 * 4), and the page each cell sits on. The arithmetic is in lines.ts and the
 * bindings read these tables, so no line is written out by hand.
 */

import type {
  ScheduleQAmounts,
  ScheduleQCreditableTaxes,
  ScheduleQLossAllocation,
  ScheduleQSubpartFGroup,
} from "../../facts/index.js";

/* The columns that hold a stated amount. Column (xi) and (xvi) are figured, (i) is a code, (xiv) a box. */
export type AmountColumn =
  "ii" | "iii" | "iv" | "v" | "vi" | "vii" | "viii" | "ix" | "x" | "xii" | "xiii" | "xv";

export type StatedAmountName = keyof (ScheduleQAmounts &
  ScheduleQCreditableTaxes &
  ScheduleQLossAllocation);

/*
 * The column of each stated amount (the column headings,
 * irs-5471-schq-face-2025::sec::face-page-1::b01 and face-page-2::b01).
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-q-1): column (xii) is
 * stated in U.S. dollars, not translated by the engine. The form prints
 * "Foreign Taxes for Which Credit Allowed (U.S. Dollars)"
 * (irs-5471-schq-face-2025::sec::face-page-2::b01), and "The amount reported
 * in column (xii) may not be the same as the sum of the amounts in columns
 * (viii) through (x)" (irs-5471-inst-2025::sec::line-4-6::b06); the
 * instructions also say "you must use the method specified in these
 * instructions" (::other-reporting-requirements::b01), while the engine's
 * rates are the H.10 daily rate and the IRS yearly average of the filer's
 * year. The engine follows the form: the filer states the dollars, because
 * which taxes are creditable is the filer's judgment and the rate follows the
 * corporation's own tax year and the date each tax accrues or is paid.
 */
export const COLUMN_OF_AMOUNT: Readonly<Record<StatedAmountName, AmountColumn>> = {
  grossIncome: "ii",
  definitelyRelatedExpenses: "iii",
  relatedPersonInterestExpense: "iv",
  otherInterestExpense: "v",
  researchAndExperimentalExpenses: "vi",
  otherExpenses: "vii",
  taxOnReattributedIncome: "viii",
  taxOnOtherDisregardedPayments: "ix",
  otherCurrentYearTaxes: "x",
  creditableForeignTaxesUsd: "xii",
  averageAssetValue: "xiii",
  lossAllocation: "xv",
};

/* Column (xi), "Net Income (column (ii) less columns (iii) through (x))" (face-page-2::b01). */
export const DEDUCTION_COLUMNS: readonly AmountColumn[] = [
  "iii",
  "iv",
  "v",
  "vi",
  "vii",
  "viii",
  "ix",
  "x",
];

const EVERY_AMOUNT: readonly AmountColumn[] = ["ii", ...DEDUCTION_COLUMNS, "xii", "xiii", "xv"];
const without = (...left: AmountColumn[]) =>
  EVERY_AMOUNT.filter((column) => !left.includes(column));

/* The kinds of row the form prints, each with its own white cells. */
export type RowKind =
  | "subpartFTotal"
  | "subpartFUnit"
  | "single"
  | "recaptured"
  | "testedTotal"
  | "testedUnit"
  | "residualTotal"
  | "residualUnit"
  | "total";

export interface RowShape {
  /* The amount columns the row prints, besides (xi) and (xvi), which every row prints. */
  amounts: readonly AmountColumn[];
  countryCode: boolean;
  unitName: boolean;
  highTaxBox: boolean;
}

/*
 * The white cells of each kind of row (irs-5471-schq-face-2025, pages 1 to 4):
 * a total row has no country code and no column (xiv); line 3 prints no
 * column (xv); line 4 prints no column (xii), and its units no (xiv) or (xv);
 * line 2 prints columns (i), (ii), (xi), (xv) and (xvi); line 5 prints no
 * column (xiii).
 */
export const ROW_SHAPES: Readonly<Record<RowKind, RowShape>> = {
  subpartFTotal: { amounts: EVERY_AMOUNT, countryCode: false, unitName: false, highTaxBox: false },
  subpartFUnit: { amounts: EVERY_AMOUNT, countryCode: true, unitName: true, highTaxBox: true },
  single: { amounts: EVERY_AMOUNT, countryCode: true, unitName: false, highTaxBox: false },
  recaptured: { amounts: ["ii", "xv"], countryCode: true, unitName: false, highTaxBox: false },
  testedTotal: { amounts: without("xv"), countryCode: false, unitName: false, highTaxBox: false },
  testedUnit: { amounts: without("xv"), countryCode: true, unitName: true, highTaxBox: true },
  residualTotal: {
    amounts: without("xii"),
    countryCode: false,
    unitName: false,
    highTaxBox: false,
  },
  residualUnit: {
    amounts: without("xii", "xv"),
    countryCode: true,
    unitName: true,
    highTaxBox: false,
  },
  total: { amounts: without("xiii"), countryCode: false, unitName: false, highTaxBox: false },
};

/* The lines with units, in form order: 1a to 1j, 3 and 4. */
export type UnitLine =
  "1a" | "1b" | "1c" | "1d" | "1e" | "1f" | "1g" | "1h" | "1i" | "1j" | "3" | "4";

/* The lines of one row: 1k to 1m and line 2. */
export type SingleLine = "1k" | "1l" | "1m" | "2";

export type TotalLine = UnitLine | SingleLine | "5";

export const SUBPART_F_GROUP_LINES: ReadonlyArray<{
  line: UnitLine;
  group: ScheduleQSubpartFGroup;
}> = [
  { line: "1a", group: "dividendsInterestRentsRoyaltiesAnnuities" },
  { line: "1b", group: "certainPropertyTransactions" },
  { line: "1c", group: "commoditiesTransactions" },
  { line: "1d", group: "foreignCurrencyGain" },
  { line: "1e", group: "incomeEquivalentToInterest" },
  { line: "1f", group: "otherForeignPersonalHoldingCompanyIncome" },
  { line: "1g", group: "foreignBaseCompanySales" },
  { line: "1h", group: "foreignBaseCompanyServices" },
  { line: "1i", group: "fullInclusionForeignBaseCompany" },
  { line: "1j", group: "insurance" },
];

export const SUBPART_F_LINES: readonly UnitLine[] = SUBPART_F_GROUP_LINES.map((each) => each.line);
export const UNIT_LINES: readonly UnitLine[] = [...SUBPART_F_LINES, "3", "4"];

/* Lines 1k to 1m (::line-1-5::b06), and the fact entry of each. */
export const SINGLE_ROW_LINES = [
  { line: "1k", entry: "internationalBoycottIncome" },
  { line: "1l", entry: "bribesKickbacksAndOtherPayments" },
  { line: "1m", entry: "section901jIncome" },
] as const;

/*
 * Line 5 adds the total row of every line above it.
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-q-2): line 2 is in line
 * 5. The form prints "5 Total" below lines 1a to 4, line 2 among them
 * (irs-5471-schq-face-2025::sec::face-page-3::b01), and the instructions say
 * nothing about line 5; line 2 is "income that is recaptured as subpart F
 * income in the current-year" (irs-5471-inst-2025::sec::line-2-4::b01),
 * whose gross income can already sit in another group. The engine follows the
 * form's layout, the only text about line 5: a total adds every line above it.
 */
export const LINES_IN_TOTAL: readonly TotalLine[] = [
  ...SUBPART_F_LINES,
  "1k",
  "1l",
  "1m",
  "2",
  "3",
  "4",
];

/* The kind of a line's total row and of its unit rows. */
export function totalRowKind(line: TotalLine): RowKind {
  if (line === "3") return "testedTotal";
  if (line === "4") return "residualTotal";
  if (line === "5") return "total";
  if (line === "2") return "recaptured";
  if (line === "1k" || line === "1l" || line === "1m") return "single";
  return "subpartFTotal";
}

export function unitRowKind(line: UnitLine): RowKind {
  if (line === "3") return "testedUnit";
  if (line === "4") return "residualUnit";
  return "subpartFUnit";
}

/*
 * "Expand the Schedule Q if you are reporting with respect to more than two
 * units" (irs-5471-inst-2025::sec::computer-generated-schedule-q::b01): the
 * form prints two unit rows under each line.
 */
export const UNIT_ROWS_PRINTED = 2;

/* Lines 1a to 1f sit on pages 1 and 2; the rest on pages 3 and 4. Columns (viii) to (xvi) are on the even page. */
const FIRST_PAGE_LINES: readonly TotalLine[] = ["1a", "1b", "1c", "1d", "1e", "1f"];
const LEFT_COLUMNS: readonly string[] = ["unit_name", "i", "ii", "iii", "iv", "v", "vi", "vii"];

export function pageOf(line: TotalLine, column: string): number {
  const first = FIRST_PAGE_LINES.includes(line) ? 0 : 2;
  return LEFT_COLUMNS.includes(column) ? first : first + 1;
}

/* A cell's field key: "0.line.1a_col_ii", "1.line.1a_1_col_xiv", "2.line.1g_2_unit_name". */
export function fieldKey(line: TotalLine, unitRow: number | undefined, column: string): string {
  const row = unitRow === undefined ? line : `${line}_${unitRow}`;
  const cell = column === "unit_name" ? "unit_name" : `col_${column}`;
  return `${pageOf(line, column)}.line.${row}_${cell}`;
}
