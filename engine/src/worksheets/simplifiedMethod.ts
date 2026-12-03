/*
 * The Simplified Method Worksheet (Pub. 575 Worksheet A,
 * irs-pub-575-2025::sec::simplified-methodworksheet-a-keep-for-your-records::b01–b03)
 * for one pension or annuity: the taxable part of this year's payments.
 * Tables 1 and 2 are irs-pub-575-2025::sec::table-1-for-line-3-above::b01.
 */

import type { AnnuityCostRecoveryFactValue } from "../facts/index.js";
import { atLeast } from "../money.js";

/* Table 1: [highest age in the row, before November 19, 1996, after November 18, 1996]. */
const TABLE_1: Array<[number, number, number]> = [
  [55, 300, 360],
  [60, 260, 310],
  [65, 240, 260],
  [70, 170, 210],
  [Infinity, 120, 160],
];
/* Table 2: [highest combined age in the row, payments]. */
const TABLE_2: Array<[number, number]> = [
  [110, 410],
  [120, 360],
  [130, 310],
  [140, 260],
  [Infinity, 210],
];

const smaller = (first: number, second: number) => (first < second ? first : second);

/*
 * Line 3: "Enter the appropriate number from Table 1 below. But if your
 * annuity starting date was after 1997 and the payments are for your life and
 * that of your beneficiary, enter the appropriate number from Table 2 below";
 * for a fixed-period annuity, "the number of monthly annuity payments under
 * the contract" (irs-pub-575-2025::sec::simplified-method::b05).
 */
function line3Of(answers: AnnuityCostRecoveryFactValue): number | undefined {
  if (answers.fixedPeriodPayments !== undefined) return answers.fixedPeriodPayments;
  if (answers.combinedAgesAtStart !== undefined && answers.startPeriod === "after_1997") {
    const combined = answers.combinedAgesAtStart;
    return TABLE_2.find(([highest]) => combined <= highest)?.[1];
  }
  const age = answers.ageAtStart;
  if (age === undefined || answers.startPeriod === undefined) return undefined;
  const after =
    answers.startPeriod === "november_19_1996_to_1997" || answers.startPeriod === "after_1997";
  const tableRow = TABLE_1.find(([highest]) => age <= highest);
  return tableRow === undefined ? undefined : after ? tableRow[2] : tableRow[1];
}

/* Line 4: line 2 divided by line 3, or line 4 of last year's worksheet. */
function line4Of(answers: AnnuityCostRecoveryFactValue, line2: number): number | undefined {
  if (answers.lastYearLine4 !== undefined) return answers.lastYearLine4;
  const line3 = line3Of(answers);
  return line3 === undefined || line3 <= 0 ? undefined : line2 / line3;
}

export interface SimplifiedMethodLines {
  line1: number;
  line5: number;
  line8: number;
  /* The taxable amount: line 1 less line 8, at least 0. */
  line9: number;
  /* Lines 10 and 11: undefined for an annuity that started before 1987. */
  line10?: number;
  line11?: number;
}

/*
 * The worksheet for this year's payments (`line1`, the 1099-R's box 1).
 * Undefined while an answer it needs is missing: the cost, the months, the
 * starting date, or line 3's age, combined ages or number of payments.
 */
export function simplifiedMethod(
  line1: number,
  answers: AnnuityCostRecoveryFactValue,
): SimplifiedMethodLines | undefined {
  if (answers.cost === undefined || answers.months === undefined) return undefined;
  if (answers.startPeriod === undefined) return undefined;
  const line2 = answers.cost;
  const line4 = line4Of(answers, line2);
  if (line4 === undefined) return undefined;
  const line5 = line4 * answers.months;
  // "If your annuity starting date was before 1987, enter this amount on line 8 below and skip lines 6, 7, 10, and 11."
  if (answers.startPeriod === "before_1987") {
    return { line1, line5, line8: line5, line9: atLeast(0, line1 - line5) };
  }
  const line6 = answers.recoveredBefore ?? 0;
  const line7 = atLeast(0, line2 - line6);
  const line8 = smaller(line5, line7);
  const line10 = line6 + line8;
  return {
    line1,
    line5,
    line8,
    line9: atLeast(0, line1 - line8),
    line10,
    line11: atLeast(0, line2 - line10),
  };
}
