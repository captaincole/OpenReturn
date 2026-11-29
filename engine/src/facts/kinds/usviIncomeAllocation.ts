/*
 * Form 8689: the U.S. Virgin Islands (USVI) part of the return of a U.S.
 * citizen or resident alien who is not a bona fide resident of the USVI and
 * has income from USVI sources (irs-8689-form-2025::sec::future-developments::b01,
 * "Who must file"). One fact per return: a joint return files one Form 8689,
 * and line 25 adds "your and your spouse's IRA deductions"
 * (irs-8689-form-2025::sec::line-25::b01). The taxpayer states each answer; no
 * one document holds them.
 *
 * The amounts are the USVI-source parts of amounts that are already on the
 * return through their own facts (the W-2, the 1099s, the business): this fact
 * adds no income and no payment to Form 1040. The sourcing rules are in the
 * instructions' Part I (part-i-income-from-the-u-s-virgin-islands::b01 and
 * after): wages where the work was done, interest where the payer is, and the
 * de minimis exception for short visits. Amounts are in U.S. dollars, the
 * currency of the USVI; a loss is below 0.
 *
 * Payments to the USVI (lines 37 to 39) are never federal payments: "Do not
 * include this amount on the federal income tax withheld lines on Form 1040"
 * (line-37::b01). A Form W-2VI is recorded as a W-2 fact for its wages with
 * box 2 left out, and its box 2 goes here (QUESTIONS.md of federal/8689).
 */

type FactRow = { key: string; value: unknown; category: string };

/* Line 15 or line 29's dotted line: one kind, with the words the form prints. */
export interface UsviListedAmount {
  description: string;
  amount: number;
}

export interface UsviIncomeAllocationFactValue {
  /*
   * A bona fide resident of the USVI for the entire year, or one considered so
   * for the year of a move; on a joint return, the spouse with the higher
   * adjusted gross income decides (future-developments::b01, b02). True files
   * no Form 8689: "Do not use this form if you were a bona fide resident".
   */
  bonaFideResidentAllYear: boolean;
  /*
   * Line 46: the person pays the USVI what line 45 shows when filing. Only
   * tax actually paid is a credit on the U.S. return (line-46::b01).
   */
  paysBalanceWithReturn: boolean;
  /* Line 46 when the person pays only part of line 45; at most line 45. */
  paymentWithReturn?: number;
  /* Part I, lines 1 to 15: the USVI-source amount of each kind. Absent means none. */
  wages?: number;
  taxableInterest?: number;
  ordinaryDividends?: number;
  /* Line 4: refunds of local (nonmirror code) USVI income taxes only. */
  taxableRefunds?: number;
  alimony?: number;
  business?: number;
  capitalGain?: number;
  otherGains?: number;
  iraDistributions?: number;
  pensionsAndAnnuities?: number;
  rentalAndPassThrough?: number;
  farm?: number;
  unemployment?: number;
  socialSecurity?: number;
  otherIncome?: UsviListedAmount[];
  /* Part II lines with no rule of their own: the part of each deduction that belongs to the USVI income. */
  educatorExpenses?: number;
  reservistArtistOfficialExpenses?: number;
  hsaDeduction?: number;
  armedForcesMoving?: number;
  /* Line 24: the penalty charged by USVI banks or USVI branches of U.S. banks (line-24::b01). */
  earlyWithdrawalPenalty?: number;
  studentLoanInterest?: number;
  /*
   * Lines 21 to 23: the USVI part of the self-employment income, on the basis
   * of Schedule SE line 3 (net profit from Schedules C and F): the lines
   * divide it by the return's own (lines-21-through-23::b01).
   */
  selfEmploymentIncome?: number;
  /*
   * Line 25 and the Archer MSA part of line 29: the USVI compensation or
   * earned income, on the basis of the IRA Deduction Worksheet's lines 8 and 9
   * (line-25::b01, line-29::b01).
   */
  compensation?: number;
  /* Line 29: other deductions of Schedule 1's "Total other adjustments" line that belong to the USVI income. */
  otherAdjustments?: UsviListedAmount[];
  /* Part IV, lines 37 to 39: payments to the USVI only. */
  incomeTaxWithheld?: number;
  estimatedTaxPayments?: number;
  extensionPayment?: number;
  /* Line 44: the part of line 42 applied to 2026 estimated tax; at most line 42. Absent: all refunded. */
  overpaymentAppliedTo2026?: number;
}

export const USVI_INCOME_ALLOCATION_KEY = "usvi_income_allocation";
const USVI_CATEGORY = "foreign";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/* The two answers every Form 8689 needs: who files, and line 46. */
const hasRequiredAnswers = (value: Record<string, unknown>) =>
  typeof value.bonaFideResidentAllYear === "boolean" &&
  typeof value.paysBalanceWithReturn === "boolean";

/*
 * The return's fact: "absent" with none, "incomplete" when it lacks a
 * required answer (the form then lists it again), else the answers.
 */
export function readUsviIncomeAllocationFact(
  facts: ReadonlyArray<FactRow>,
): UsviIncomeAllocationFactValue | "absent" | "incomplete" {
  const row = facts.find(
    (fact) => fact.category === USVI_CATEGORY && fact.key === USVI_INCOME_ALLOCATION_KEY,
  );
  if (row === undefined) return "absent";
  if (!isRecord(row.value) || !hasRequiredAnswers(row.value)) return "incomplete";
  return row.value as unknown as UsviIncomeAllocationFactValue;
}
