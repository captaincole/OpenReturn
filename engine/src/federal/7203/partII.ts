/*
 * Form 7203 Part II, the debt basis (irs-7203-inst-2025::sec::part-ii::b01 to
 * ::line-34::b01): one column for each loan, (a) to (c), and the total in
 * column (d). Every amount comes from passThrough/debtBasis.ts through
 * figureBasis; a shareholder with no loans leaves the part blank.
 */

import { roundToPlaces, wholePart } from "../../money.js";
import { unsupported } from "../../types.js";
import type { BasisFigures, DebtColumn } from "../passThrough/basis.js";
import { REPAYMENT_RATIO_PLACES } from "../passThrough/debtBasis.js";
import { aboveZero, fromFigures, type Fn } from "./figures.js";

/* When a line prints: always for a loan, only above 0, or only with a repayment (line 19). */
type Shown = "always" | "aboveZero" | "repaid";
type AmountLine = Exclude<keyof DebtColumn, "kind" | "line25">;

/*
 * Lines 19, 26 and 32 to 34 belong to a repayment ("Section C—Gain on Loan
 * Repayment"); without one they stay blank. Lines 17, 22, 23, 28 and 30 are
 * amounts the line enters "if any" and print only above 0.
 */
const DEBT_LINES: Array<[stem: string, line: AmountLine, shown: Shown]> = [
  ["0.line.16_loan_balance_beginning", "line16", "always"],
  ["0.line.17_additional_loans", "line17", "aboveZero"],
  ["0.line.18_loan_balance_before_repayment", "line18", "always"],
  ["0.line.19_principal_debt_repayment", "line19", "repaid"],
  ["0.line.20_loan_balance_end", "line20", "always"],
  ["1.line.21_debt_basis_beginning", "line21", "always"],
  ["1.line.22_amount_from_line_17", "line22", "aboveZero"],
  ["1.line.23_debt_basis_restoration", "line23", "aboveZero"],
  ["1.line.24_debt_basis_before_repayment", "line24", "always"],
  ["1.line.26_nontaxable_debt_repayment", "line26", "repaid"],
  ["1.line.27_debt_basis_before_nondeductible", "line27", "always"],
  ["1.line.28_nondeductible_expenses_excess", "line28", "aboveZero"],
  ["1.line.29_debt_basis_before_losses", "line29", "always"],
  ["1.line.30_allowable_losses_excess", "line30", "aboveZero"],
  ["1.line.31_debt_basis_end", "line31", "always"],
  ["1.line.32_repayment", "line32", "repaid"],
  ["1.line.33_nontaxable_repayments", "line33", "repaid"],
  ["1.line.34_reportable_gain", "line34", "repaid"],
];

function shownAmount(column: Omit<DebtColumn, "kind" | "line25">, line: AmountLine, shown: Shown) {
  if (shown === "aboveZero") return aboveZero(column[line]);
  if (shown === "repaid") return column.line19 > 0 ? column[line] : undefined;
  return column[line];
}

const LOAN_COLUMNS = ["a", "b", "c"] as const;
const PRINTED_LOANS = LOAN_COLUMNS.length;

const MORE_THAN_THREE =
  "More than three loans: the rest need additional copies of Part II (irs-7203-inst-2025::sec::part-ii::b01), which the engine does not print; column (d) holds every loan.";

/* A column (a) to (c) cell: blank for a loan the shareholder does not have. */
function loanCell(index: number, read: (loan: DebtColumn) => unknown): Fn {
  return fromFigures((figures: BasisFigures) => {
    if (figures.loans.length > PRINTED_LOANS) return unsupported(MORE_THAN_THREE);
    const loan = figures.loans[index];
    return loan ? read(loan) : undefined;
  });
}

/* Line 25 as printed: the ratio with its four places ("1.0000", "0.5000"). */
function ratioText(ratio: number | undefined): string | undefined {
  if (ratio === undefined) return undefined;
  const scale = 10 ** REPAYMENT_RATIO_PLACES;
  const scaled = roundToPlaces(ratio * scale, 0);
  const fraction = String(scaled % scale).padStart(REPAYMENT_RATIO_PLACES, "0");
  return `${wholePart(scaled / scale)}.${fraction}`;
}

/*
 * The Section A boxes: "You must account for each formal note ... in its own
 * column"; an open account is a loan with no written instrument
 * (::part-ii::b01). The older one-total answers give no kind: both blank.
 */
function kindBoxes(): Record<string, Fn> {
  return Object.fromEntries(
    LOAN_COLUMNS.flatMap((column, index) => [
      [
        `0.line.section_a_formal_note_col_${column}`,
        loanCell(index, (loan) => (loan.kind ? loan.kind === "formal_note" : undefined)),
      ],
      [
        `0.line.section_a_open_account_col_${column}`,
        loanCell(index, (loan) => (loan.kind ? loan.kind === "open_account" : undefined)),
      ],
    ]),
  );
}

/* Part II, every column; line 25 has no column (d) (its box is shaded). */
export function partIIBindings(): Record<string, Fn> {
  const perLoan = DEBT_LINES.flatMap(([stem, line, shown]) =>
    LOAN_COLUMNS.map((column, index): [string, Fn] => [
      `${stem}_col_${column}`,
      loanCell(index, (loan) => shownAmount(loan, line, shown)),
    ]),
  );
  const totals = DEBT_LINES.map(([stem, line, shown]): [string, Fn] => [
    `${stem}_col_d`,
    fromFigures((figures) => (figures.debt ? shownAmount(figures.debt, line, shown) : undefined)),
  ]);
  const ratios = LOAN_COLUMNS.map((column, index): [string, Fn] => [
    `1.line.25_repayment_basis_ratio_col_${column}`,
    loanCell(index, (loan) => ratioText(loan.line25)),
  ]);
  return Object.fromEntries([...perLoan, ...totals, ...ratios, ...Object.entries(kindBoxes())]);
}
