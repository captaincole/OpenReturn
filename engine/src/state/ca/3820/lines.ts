/*
 * FTB 3820, High-Road Cannabis Tax Credit: the arithmetic, pure. Written by
 * hand from ca-3820-inst-2025 and the form face (ca-3820-face-2025). The
 * instructions' examples (General Information H and the Worksheet I examples)
 * are the unit tests (.scratch/evidence.md lists them).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * "For taxable years beginning on or after January 1, 2023, and before
 * January 1, 2028, the High-Road Cannabis Tax Credit (HRCTC) will be
 * available" (ca-3820-inst-2025::sec::general-information::b01). The engine
 * figures 2025.
 */
export const FIRST_CREDIT_YEAR = 2023;
export const LAST_CREDIT_YEAR = 2027;
export const TAX_YEAR = 2025;

export const creditYearOpen = (year: number): boolean =>
  year >= FIRST_CREDIT_YEAR && year <= LAST_CREDIT_YEAR;

/* "The credit is allowed to a qualified taxpayer in an amount equal to 25% of qualified expenditures" (::general-information::b01). */
export const CREDIT_RATE = 0.25;

/* Line 6: "Enter the smaller of line 5 or $250,000" (the form; ::e-limitations::b01). */
export const CREDIT_LIMIT = 250_000;

/*
 * "The total of all business credits including the carryover of any business
 * credit for the taxable year may not reduce the 'net tax' ... by more than
 * $5,000,000" for taxable years 2024 to 2026 (::general-information::b02).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* "Use credit code 246" (::line-10a-credit-claimed::b01). */
export const HIGH_ROAD_CREDIT_CODE = "246";

/*
 * The Credit Table's name for code 246 is "High-Road Cannabis Tax"
 * (ca-540-sched-p-inst-2025::sec::credit-table::b01); it fits the printed name boxes.
 */
export const HIGH_ROAD_CREDIT_NAME = "High-Road Cannabis Tax";

/* Line 10b: "If you are not a corporation, enter -0-" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * The hourly amounts of Worksheet I column (j), by the calendar year of the
 * period: 150% and 350% of the California minimum wage, $16.50 in 2025 and
 * $16.90 in 2026 (::instructions-for-worksheet-i-qualified-employment-compensation-expenditures::b03).
 */
export const HOURLY_LIMITS: Readonly<Record<number, { floor: number; cap: number }>> = {
  2025: { floor: 24.75, cap: 57.75 },
  2026: { floor: 25.35, cap: 59.15 },
};

/*
 * R&TC 17053.64(b)(1): a full-time employee is paid wages subject to
 * California withholding (UIC Div. 6) for services averaging at least 35 hours
 * per week, or is a salaried full-time employee under Labor Code § 515.
 * General Information H Example 4 treats a full calendar year as 52 weeks
 * (1,820 hours = 35 hours/week).
 */
export const FULL_TIME_HOURS_PER_WEEK = 35;
export const WEEKS_PER_YEAR = 52;

/* One Worksheet I row: columns (c) to (g), plus full-time and withholding tests. */
export interface WorksheetIInput {
  hours: number;
  wages: number;
  healthInsurance: number;
  childcare: number;
  retirement: number;
  /* Period length in weeks (52-week full-year convention); undefined skips the 35 hr/wk check. */
  periodWeeks?: number;
  /* Salaried employee paid for full-time employment (Labor Code § 515; R&TC 17053.64(b)(1)(B)). */
  salariedFullTime?: boolean;
  /* Wages subject to California withholding (UIC Div. 6; R&TC 17053.64(b)(1)). Absent: true. */
  subjectToCaliforniaWithholding?: boolean;
}

/* Columns (h) to (k) of one row, with their cents. */
export interface WorksheetIRow {
  totalCompensation: number;
  perHour: number;
  allowedHourly: number;
  qualified: number;
}

/*
 * One row of Worksheet I.
 * - (h) "Add cols. (d), (e), (f) and (g)"; (i) "Divide col. (h) by col. (c)".
 * - "If the hourly wage (column (d) divide by column (c)) is greater than
 *   $57.75, the employee's total compensation is not a qualified expenditure"
 *   (::example-1-and-example-2::b06): column (j) and column (k) are 0.
 * - (j): "If the amount on column (i) is less than $24.75, enter 0 in column
 *   (j). If the amount in column (i) is more than $24.75, enter in column (j)
 *   the smaller of the amount in column (i) or $57.75" (::b06). Exactly
 *   $24.75 qualifies: compensation "must be at least 150% of the California
 *   minimum wage" (::instructions-for-worksheet-i-...::b02; QUESTIONS.md).
 *
 * DECISION (2026-11-28, by the author, 3820-1): column (k) multiplies column
 * (c) by column (j) with its full precision, not by the cents column (j) prints.
 * - The column: "(j) Allowed hourly amount" and "(k) ... Col. (c) x col. (j)"
 *   (ca-3820-inst-2025::sec::example-1-and-example-2::b02), and the example
 *   prints column (j) as $26.67: 300 x $26.67 is $8,001.00.
 * - The example: the same row prints column (k) as $8,000.00, column (h)
 *   itself; every row of both examples does the same, and line 1 is
 *   $109,500.00 (::b02 to ::b05).
 * The engine follows the published example: with column (j) equal to column
 * (i), column (k) is column (h), so no rounding of a rate moves the credit.
 */
export function worksheetIRow(input: WorksheetIInput, periodYear: number): WorksheetIRow {
  const limits = HOURLY_LIMITS[periodYear];
  const totalCompensation = sum(
    input.wages,
    input.healthInsurance,
    input.childcare,
    input.retirement,
  );
  const perHour = totalCompensation / input.hours;
  const hourlyWage = input.wages / input.hours;
  const failsWithholding = input.subjectToCaliforniaWithholding === false;
  const failsFullTime =
    input.salariedFullTime !== true &&
    input.periodWeeks !== undefined &&
    input.hours / input.periodWeeks < FULL_TIME_HOURS_PER_WEEK - 1e-9;
  if (failsWithholding || failsFullTime || hourlyWage > limits.cap || perHour < limits.floor) {
    return { totalCompensation, perHour, allowedHourly: 0, qualified: 0 };
  }
  if (perHour <= limits.cap) {
    return { totalCompensation, perHour, allowedHourly: perHour, qualified: totalCompensation };
  }
  return {
    totalCompensation,
    perHour,
    allowedHourly: limits.cap,
    qualified: input.hours * limits.cap,
  };
}

/*
 * Line 1: "Add the amounts on col. (k). Enter the result here and on form FTB
 * 3820, line 1" (::worksheet-i-qualified-employment-compensation-expenditures-see-instructions-2::b02).
 * The rows keep their cents and only the total rounds.
 */
export const line1 = (qualified: readonly number[]): number => roundDollars(sum(...qualified));

/* Lines 2 and 3: the amounts the employer paid, rounded. */
export const statedLine = (amount: number): number => roundDollars(atLeast(0, amount));

/* Line 4: "Add line 1 through line 3" (the form). */
export const line4 = (line1Amount: number, line2: number, line3: number): number =>
  line1Amount + line2 + line3;

/* Line 5: "Multiply line 4 by 25%" (the form). */
export const line5 = (line4Amount: number): number => roundDollars(line4Amount * CREDIT_RATE);

/* Line 6: "Enter the smaller of line 5 or $250,000" (the form). */
export const line6 = (line5Amount: number): number => Math.min(line5Amount, CREDIT_LIMIT);

/* Line 9: "Add line 6 through line 8" (the form). */
export const line9 = (line6Amount: number, line7: number, line8: number): number =>
  line6Amount + line7 + line8;

/* Line 11: "Add lines 10a, 10b, and 10c, subtract the result from line 9" (the form). */
export const line11 = (line9Amount: number, claimed: number, assigned: number, elected: number) =>
  atLeast(0, line9Amount - claimed - assigned - elected);

/*
 * Line 10a of each form when more than one FTB 3820 files: "enter the sum of
 * credit claimed on line 10a from all forms FTB 3820 on your current year tax
 * return" (::line-10a-credit-claimed::b01). The return's credit used goes to
 * the forms in their order, the business's own form first, each up to its
 * line 9 (QUESTIONS.md).
 */
export function claimedByForm(available: readonly number[], used: number): number[] {
  let left = used;
  return available.map((amount) => {
    const claimed = Math.min(amount, atLeast(0, left));
    left -= claimed;
    return claimed;
  });
}
