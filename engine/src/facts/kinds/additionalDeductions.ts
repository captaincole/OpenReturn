/*
 * Schedule 1-A (Form 1040), Additional Deductions: the answers its Parts I to
 * IV read. For 2025, Forms W-2, 1099-NEC, 1099-MISC and 1099-K "were not
 * updated to separately identify tips" (irs-1040-inst-2025::sec::part-ii::b01),
 * and qualified overtime "was not required to be separately accounted for"
 * (part-iii::b01). So the qualified amounts are the taxpayer's own figures, by
 * a method the instructions name, and each is a stated answer.
 *
 * The facts tied to a document share its key, as a tip record does
 * (tips.ts): `employer.<slug>.qualified_tips` and
 * `employer.<slug>.qualified_overtime` belong to the W-2 `employer.<slug>`,
 * and `business.<id>.qualified_tips` to the Schedule C business `business.<id>`.
 */

type FactRow = { key: string; value: unknown; category: string };
type Owner = "taxpayer" | "spouse";

/*
 * One employer's row of the Qualified Tips From More Than One Employer
 * Worksheet (irs-1040-inst-2025::sec::line-5::b02), which lines 4a and 4b are
 * for a single employer. Only tips from an occupation on the list at
 * IRS.gov/TippedOccupations, not from an SSTB employer, paid voluntarily
 * (qualified-tips::b01 to b10). A job whose tips are not qualified states 0.
 */
export interface EmployeeQualifiedTipsValue {
  /* Whose job on a joint return. Without it, the employer's W-2 places it. */
  owner?: Owner;
  /*
   * Column (b), line 4a: the qualified tips the employer reported in W-2 box 7,
   * or the tips reported to the employer on Forms 4070, or in W-2 box 14
   * (methods 1 to 3, qualified-tips::b10, b11).
   */
  reportedTips: number;
  /* Column (c), line 4b: the qualified tips in this employer's Form 4137 column 1(c) (method 4). Absent: none. */
  form4137Tips?: number;
}

/*
 * One row of the Multiple Trades or Businesses Worksheet
 * (irs-1040-inst-2025::sec::line-10-2::b01, b02) for a Schedule C business.
 * Column (b), the net profit, is the business's Schedule C line 31.
 */
export interface BusinessQualifiedTipsValue {
  /* Column (i): the qualified tips included in the business's Forms 1099-NEC box 1, 1099-MISC box 3 or 1099-K box 1a. */
  tipsOnForms1099: number;
  /*
   * Column (c): the deductions allocable to the business that are not on
   * Schedule C: the deductible part of self-employment tax, SEP, SIMPLE and
   * qualified plan contributions, self-employed health insurance
   * (line-5::b01, b03). 0 when none.
   */
  otherAllocableDeductions: number;
}

/*
 * How the qualified overtime ("the 'half' portion of 'time-and-a-half'") was
 * figured (irs-1040-inst-2025::sec::part-iii::b05 to b08).
 *  - premium: a statement or W-2 box 14 shows the FLSA Overtime Premium, the
 *    employer gave it, or a reasonable method found it (method 1, method 5).
 *  - overtime_pay: a statement shows the whole pay for the overtime hours,
 *    paid at rateMultiple times the regular rate (methods 2 and 4).
 *  - pay_over_regular: a statement shows the overtime pay over the regular
 *    rate, paid at rateMultiple times the regular rate (method 3).
 */
export type QualifiedOvertimeAmount =
  | { method: "premium"; flsaPremium: number }
  | { method: "overtime_pay"; overtimePay: number; rateMultiple: number }
  | { method: "pay_over_regular"; payOverRegular: number; rateMultiple: number };

/* Line 14a: one employer's qualified overtime in W-2 box 1 (or deferred out of box 1, line-14a::b01). */
export interface EmployeeQualifiedOvertimeValue {
  owner?: Owner;
  overtime: QualifiedOvertimeAmount;
}

/* Line 14b: one payor's qualified overtime in Form 1099-NEC box 1 or 1099-MISC box 3 (line-14b::b01). */
export interface NonemployeeQualifiedOvertimeValue {
  owner: Owner;
  payerName: string;
  overtime: QualifiedOvertimeAmount;
}

/*
 * Line 22: one loan for an applicable passenger vehicle
 * (irs-1040-inst-2025::sec::part-iv::b01 to b07, line-22-2::b01).
 */
export interface CarLoanFactValue {
  owner: Owner;
  /* Column (i): the vehicle identification number, 17 characters. */
  vin: string;
  /*
   * The taxpayer confirms the loan and the vehicle qualify: originated by the
   * taxpayer after December 31, 2024, to buy a new vehicle for personal use,
   * secured by a first lien; final assembly in the United States, under
   * 14,000 pounds (part-iv::b02, b05, b06). A loan that does not is left out.
   */
  meetsRequirements: boolean;
  /* The interest paid or accrued on the loan in 2025, with any amount deducted elsewhere. */
  interestPaid: number;
  /* Column (ii): the part of interestPaid deducted on Schedule C, E or F. Absent: none. */
  interestDeductedElsewhere?: number;
}

export interface CarLoanFact {
  key: string;
  value: CarLoanFactValue;
}

export interface QualifiedTipsFact<T> {
  key: string;
  /* The slug of the W-2 (employer.<slug>) or the id of the business (business.<id>). */
  slug: string;
  value: T;
}

export const ADDITIONAL_DEDUCTION_KEYS = {
  /* Line 2a: income from Puerto Rico excluded by a bona fide resident, a number (part-i::b01). */
  puertoRicoExcludedIncome: "additional_deductions.puerto_rico_excluded_income",
} as const;

const QUALIFIED_TIPS_END = "qualified_tips";
const QUALIFIED_OVERTIME_END = "qualified_overtime";
const NONEMPLOYEE_OVERTIME_PREFIX = "qualified_overtime";
const CAR_LOAN_PREFIX = "car_loan";

export const makeEmployeeQualifiedTipsFactKey = (employerSlug: string): string =>
  `employer.${employerSlug}.${QUALIFIED_TIPS_END}`;
export const makeBusinessQualifiedTipsFactKey = (businessId: string): string =>
  `business.${businessId}.${QUALIFIED_TIPS_END}`;
export const makeEmployeeQualifiedOvertimeFactKey = (employerSlug: string): string =>
  `employer.${employerSlug}.${QUALIFIED_OVERTIME_END}`;
export const makeNonemployeeQualifiedOvertimeFactKey = (payerSlug: string): string =>
  `${NONEMPLOYEE_OVERTIME_PREFIX}.${payerSlug}`;
export const makeCarLoanFactKey = (loanSlug: string): string => `${CAR_LOAN_PREFIX}.${loanSlug}`;

/* The middle part of a three-part key `<start>.<slug>.<end>`, else undefined. */
function slugBetween(key: string, start: string, end: string): string | undefined {
  const parts = key.split(".");
  return parts.length === 3 && parts[0] === start && parts[2] === end && parts[1] !== ""
    ? parts[1]
    : undefined;
}

const isTwoPartKey = (key: string, prefix: string): boolean => {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === prefix && parts[1] !== "";
};

function slugged<T>(facts: ReadonlyArray<FactRow>, start: string, end: string) {
  return facts.flatMap((row): QualifiedTipsFact<T>[] => {
    const slug = slugBetween(row.key, start, end);
    return slug === undefined ? [] : [{ key: row.key, slug, value: row.value as T }];
  });
}

/* Every employee qualified-tips fact, in fact order: the order of the worksheet rows. */
export const getEmployeeQualifiedTipsFacts = (facts: ReadonlyArray<FactRow>) =>
  slugged<EmployeeQualifiedTipsValue>(facts, "employer", QUALIFIED_TIPS_END);

export const getBusinessQualifiedTipsFacts = (facts: ReadonlyArray<FactRow>) =>
  slugged<BusinessQualifiedTipsValue>(facts, "business", QUALIFIED_TIPS_END);

export const getEmployeeQualifiedOvertimeFacts = (facts: ReadonlyArray<FactRow>) =>
  slugged<EmployeeQualifiedOvertimeValue>(facts, "employer", QUALIFIED_OVERTIME_END);

export function getNonemployeeQualifiedOvertimeFacts(
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; value: NonemployeeQualifiedOvertimeValue }> {
  return facts
    .filter((row) => isTwoPartKey(row.key, NONEMPLOYEE_OVERTIME_PREFIX))
    .map((row) => ({ key: row.key, value: row.value as NonemployeeQualifiedOvertimeValue }));
}

/* Every car loan fact, in fact order: the order of the line 22 rows. */
export function getCarLoanFacts(facts: ReadonlyArray<FactRow>): CarLoanFact[] {
  return facts
    .filter((row) => isTwoPartKey(row.key, CAR_LOAN_PREFIX))
    .map((row) => ({ key: row.key, value: row.value as CarLoanFactValue }));
}
