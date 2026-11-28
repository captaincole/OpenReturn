/*
 * FTB 3504, Enrolled Tribal Member Certification: the arithmetic, pure.
 * Written by hand from ca-3504-inst-2025 and ca-3504-face-2025; no published
 * example with numbers exists (QUESTIONS.md). The form computes no total: it
 * lists each exempt amount (line 4 column (d)), and Schedule CA (540) takes the
 * amounts off federal income by the line that holds them.
 */

import type { CaTribalIncomeType } from "../../../facts/index.js";
import { printedDate } from "../../../federal/4797/dates.js";
import { roundDollars, sum } from "../../../money.js";

/* The rows the form prints: line 2 has two, line 4 three, line 5 two properties (ca-3504-face-2025). */
export const LINE_2_ROWS = 2;
export const LINE_4_ROWS = 3;
export const LINE_5_PROPERTIES = 2;

/*
 * Line 4 column (c), "Income type (wages, per capita income, etc.)"
 * (ca-3504-face-2025::sec::face-part-iii::b01). "Other" prints the member's words.
 */
export const INCOME_TYPE_LABEL: Readonly<Record<Exclude<CaTribalIncomeType, "other">, string>> = {
  wages: "Wages",
  military: "Military compensation",
  per_capita: "Per capita income",
};

/* One line 4 row, as the rules read it. */
export interface ExemptRow {
  type: CaTribalIncomeType;
  amount: number;
  /* A per capita row's whole federal amount, when only part qualifies (the fact's federalAmount). */
  federalAmount?: number;
}

/*
 * A row is exempt income. Earned income needs the member to "reside within any
 * California Indian country"; per capita income needs the member to "reside in
 * your tribe's California Indian country"
 * (ca-3504-inst-2025::sec::exemption-requirements::b01;
 * ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-16::b02: "California
 * taxes per capita distributions received by California resident tribal members
 * who reside outside their affiliated tribal Indian country").
 */
export function rowIsExempt(row: ExemptRow, residesInOwnTribesIndianCountry: boolean): boolean {
  return row.type !== "per_capita" || residesInOwnTribesIndianCountry;
}

/* Line 4 column (d): the amount in whole dollars. */
export function columnD(amount: number): number {
  return roundDollars(amount);
}

/*
 * The exempt amounts by the Schedule CA (540) line that takes them. "Enter
 * earnings on Schedule CA (540), Part I ... applicable line 1a through line 1h,
 * column B. Enter any other income that is included in federal income that is
 * exempt for California on ... line 8z, column B"
 * (ftb-pub-1001-2025::sec::item-differences-between-federal::b02). Wages and
 * military pay are W-2 wages (line 1a); per capita income is line 8z. Each
 * total keeps the cents while adding and rounds once (the 1040 rounding rule).
 */
export interface TribalExemptAmounts {
  /* Schedule CA line 1a column B: wages and military compensation. */
  line1a: number;
  /* The military compensation within line1a (the AGI percentage rule, Pub. 1001). */
  military: number;
  /* Schedule CA line 8z column B: per capita income. */
  line8z: number;
  /*
   * The same per capita sources in federal income (line 8z column A): line8z
   * plus the part of each payment that does not qualify. "Enter on line 8z,
   * column B the income included in federal income that is exempt for
   * California" (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15).
   */
  line8zFederal: number;
  /* Other earned income, whose Schedule CA line the instructions do not settle. */
  other: number;
}

const totalOf = (rows: readonly ExemptRow[], types: readonly CaTribalIncomeType[]) =>
  roundDollars(sum(...rows.filter((row) => types.includes(row.type)).map((row) => row.amount)));

export function scheduleCaAmounts(rows: readonly ExemptRow[]): TribalExemptAmounts {
  return {
    line1a: totalOf(rows, ["wages", "military"]),
    military: totalOf(rows, ["military"]),
    line8z: totalOf(rows, ["per_capita"]),
    line8zFederal: roundDollars(
      sum(
        ...rows
          .filter((row) => row.type === "per_capita")
          .map((row) => row.federalAmount ?? row.amount),
      ),
    ),
    other: totalOf(rows, ["other"]),
  };
}

/* "mm/dd/yyyy – mm/dd/yyyy" (ca-3504-inst-2025::sec::part-i-tribal-information::b01), from YYYY-MM-DD dates. */
export function dateRange(from: string, to: string): string {
  return `${printedDate(from)} - ${printedDate(to)}`;
}
