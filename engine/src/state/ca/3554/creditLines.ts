/*
 * FTB 3554 items A to C, Part I and Part II lines 17 to 21: the credit the
 * taxpayer's own business generates, from the stated business (pure). Lines
 * 22 to 27 are in creditUsed.ts.
 */

import type {
  CaNewEmploymentEmployee,
  CaNewEmploymentHeadCount,
  CaNewEmploymentWagePeriod,
} from "../../../facts/index.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { NewEmploymentBusiness } from "./filingInfo.js";
import {
  applicablePercentage,
  cappedHours,
  creditGenerated,
  EARLIEST_HIRE_DATE,
  EXCLUDED_CODE_PREFIXES,
  EXCLUDED_CODES,
  EXCLUDED_ROLLUP_PBA_CODES,
  fullTimeEquivalents,
  hourlyEquivalents,
  netIncrease,
  QUALIFIED_WAGE_FLOOR,
  qualifiedWagePerHour,
  salariedEquivalents,
  SALARY_HOURS_PER_YEAR,
  SEAL_CODE_PREFIXES,
  SEAL_CODES,
  SEAL_QUALIFIED_WAGE_FLOOR,
  SMALL_BUSINESS_GROSS_RECEIPTS,
  TAX_YEAR_END,
  TAX_YEAR_START,
  tentativeCredit,
  totalWeeks,
  worksheetRowCredit,
} from "./lines.js";

/* Lines 1 to 8 (Section A) or 9 to 16 (Section B). */
export interface HeadCountLines {
  fullYear: number;
  hourlyCount: number;
  hours: number;
  hourlyEquivalents: number;
  salariedCount: number;
  weeks: number;
  salariedEquivalents: number;
  fullTimeEquivalents: number;
}

/* Where the own credit stops, when it does. */
export type OwnCreditStop =
  | "no_reservation"
  | "excluded_business"
  | "relocated_without_offers"
  | "no_net_increase"
  | "no_qualified_employee";

/* One Worksheet 1 row: one employee at one rate of pay. */
export interface WorksheetRow {
  employee: string;
  hourlyWage: number;
  floor: number;
  qualifiedPerHour: number;
  hours: number;
  credit: number;
}

/* Items A to C and lines 1 to 21; a line is undefined when the form stops before it. */
export interface OwnCreditLines {
  lineA: "yes" | "no";
  lineB?: "yes" | "no";
  lineC?: string;
  baseYear?: string;
  /* Undefined when the business first commenced in California in 2025 (line 8 is 0). */
  base?: HeadCountLines;
  current?: HeadCountLines;
  line8?: number;
  line16?: number;
  line17?: number;
  line18?: number;
  line19?: number;
  line20?: number;
  line21?: number;
  worksheet: WorksheetRow[];
  stop?: OwnCreditStop;
  /* Set when the own credit cannot be determined (e.g., unresolved PBA roll-up code at >= $2,000,000). */
  gap?: Unsupported;
  /* Line 21, or 0 when the form stops. */
  generated: number;
}

export function headCountLines(count: CaNewEmploymentHeadCount): HeadCountLines {
  const hours = cappedHours(count.partYearHourlyHours);
  const weeks = totalWeeks(count.partYearSalariedWeeks);
  const hourly = hourlyEquivalents(hours);
  const salaried = salariedEquivalents(weeks);
  return {
    fullYear: count.fullYearEmployees,
    hourlyCount: count.partYearHourlyHours.length,
    hours,
    hourlyEquivalents: hourly,
    salariedCount: count.partYearSalariedWeeks.length,
    weeks,
    salariedEquivalents: salaried,
    fullTimeEquivalents: fullTimeEquivalents(count.fullYearEmployees, hourly, salaried),
  };
}

const startsWithAny = (code: string, prefixes: readonly string[]) =>
  prefixes.some((prefix) => code.startsWith(prefix));

/* A SEAL NAICS/PBA code (the form; ::seal-industries::b02). */
export const isSealCode = (code: string): boolean =>
  startsWithAny(code, SEAL_CODE_PREFIXES) || (SEAL_CODES as readonly string[]).includes(code);

/* Line B: "Yes" for a business that says it is in a SEAL industry and has a SEAL code (the form). */
export const isSealBusiness = (business: NewEmploymentBusiness): boolean =>
  business.sealIndustry && isSealCode(business.principalBusinessActivityCode);

/* An excluded NAICS/PBA code (ca-3554-booklet-2025::sec::g-excluded-businesses::b02). */
export const isExcludedCode = (code: string): boolean =>
  (EXCLUDED_CODES as readonly string[]).includes(code) ||
  startsWithAny(code, EXCLUDED_CODE_PREFIXES);

/* An FTB 3554 PBA chart roll-up code that mixes excluded and non-excluded NAICS codes. */
export const isExcludedRollupCode = (code: string): boolean =>
  (EXCLUDED_ROLLUP_PBA_CODES as readonly string[]).includes(code);

/*
 * Whether the small-business gross receipts test is needed to evaluate industry
 * exclusion: true for exact excluded codes, or for roll-up PBA codes without a
 * non-excluded six-digit NAICS code.
 */
export const needsGrossReceiptsForExclusion = (code: string, naicsCode?: string): boolean =>
  isExcludedCode(code) ||
  (naicsCode !== undefined
    ? isExcludedCode(naicsCode) || isExcludedRollupCode(naicsCode)
    : isExcludedRollupCode(code));

const isExcludedBusiness = (business: NewEmploymentBusiness): boolean =>
  isExcludedCode(business.principalBusinessActivityCode) ||
  (business.naicsCode !== undefined && isExcludedCode(business.naicsCode));

const isUnresolvedRollupCode = (business: NewEmploymentBusiness): boolean =>
  !isExcludedBusiness(business) &&
  isExcludedRollupCode(business.naicsCode ?? business.principalBusinessActivityCode);

/*
 * Small business: prior-year California gross receipts < $2,000,000
 * (::small-business-gross-receipts::b01; R&TC 17053.73(b)(18)(A)). Never
 * includes a sexually oriented business (R&TC 17053.73(b)(18)(C)(i)).
 */
const isSmallBusiness = (business: NewEmploymentBusiness): boolean =>
  business.sexuallyOrientedBusiness !== true &&
  (business.priorYearGrossReceipts ?? SMALL_BUSINESS_GROSS_RECEIPTS) <
    SMALL_BUSINESS_GROSS_RECEIPTS;

const UNRESOLVED_ROLLUP_CODE = unsupported(
  "FTB 3554 line C uses an FTB PBA chart roll-up code (561300, 711100, or 713200) that includes both excluded NAICS codes (561320, 711110, 713210; R&TC 17053.73(b)(14)(C)(i), (iii), (iv)) and non-excluded industries, and prior-year gross receipts are $2,000,000 or more without a specific six-digit NAICS code (naicsCode); the engine cannot determine whether the business is excluded.",
);

/*
 * "No sexually oriented businesses may be a qualified taxpayer regardless of
 * their status as a small business" (::g-excluded-businesses::b03; R&TC
 * 17053.73(b)(14)(C)(v)(I), (b)(18)(C)(i)). "These otherwise disqualified
 * businesses may be qualified if they are considered a small business"
 * (::g-excluded-businesses::b01): gross receipts of less than $2,000,000 in
 * 2024 (::small-business-gross-receipts::b01).
 */
export const isQualifiedTaxpayer = (business: NewEmploymentBusiness): boolean => {
  if (business.sexuallyOrientedBusiness === true) return false;
  if (!isExcludedBusiness(business)) return true;
  return isSmallBusiness(business);
};

/*
 * DECISION (2026-11-28, by the author): a salaried employee's hourly wage is
 * the annual salary divided by 2,000 hours (decision A170).
 * - The booklet: "Wages for salaried employees must be converted to an hourly
 *   amount. A reasonable way to do this would be to divide the annualized
 *   salary by 2,000 hours" (ca-3554-booklet-2025::sec::e-qualified-wages::b01).
 * - The statute names no method: "or an equivalent amount for salaried
 *   employees" (ca-rtc-2025::sec::s17053.73::b-15-A-ii-I), and the
 *   full-time equivalent of a salaried employee is weeks over 52
 *   (ca-3554-booklet-2025::sec::base-year::b02), not hours.
 * The engine uses the booklet's method on every return: it is the only one
 * the form's own instructions name.
 */
export const hourlyWageOf = (period: CaNewEmploymentWagePeriod): number =>
  period.hourlyWage ?? (period.annualSalary ?? 0) / SALARY_HOURS_PER_YEAR;

/*
 * An employee whose wages count in 2025: hired on or after January 1, 2020
 * (::all-taxpayers::b01) and not after 2025; one hired in 2025 also needs
 * starting wages "at least 150%" (SEAL: 100%) of the minimum wage
 * (::all-other-qualified-taxpayers::b01, ::qualified-seal-taxpayers::b01),
 * the first stated rate of pay.
 */
export function countsIn2025(employee: CaNewEmploymentEmployee, floor: number): boolean {
  if (employee.hireDate < EARLIEST_HIRE_DATE || employee.hireDate > TAX_YEAR_END) return false;
  if (employee.hireDate < TAX_YEAR_START) return true;
  const first = employee.wagePeriods[0];
  return first !== undefined && hourlyWageOf(first) >= floor;
}

/* Worksheet 1 rows of the employees whose wages count. */
export function worksheetRows(
  employees: readonly CaNewEmploymentEmployee[],
  floor: number,
): WorksheetRow[] {
  return employees.flatMap((employee) =>
    employee.wagePeriods.map((period) => {
      const hourlyWage = hourlyWageOf(period);
      const qualifiedPerHour = qualifiedWagePerHour(hourlyWage, floor);
      return {
        employee: employee.name,
        hourlyWage,
        floor,
        qualifiedPerHour,
        hours: period.hours,
        credit: worksheetRowCredit(qualifiedPerHour, period.hours),
      };
    }),
  );
}

/* Part I: lines 1 to 17. Line 8 is 0 for a business that first commenced in 2025 (::base-year::b03). */
function partI(business: NewEmploymentBusiness) {
  const base =
    business.firstCommencedInCaliforniaThisYear || business.baseYearHeadCount === undefined
      ? undefined
      : headCountLines(business.baseYearHeadCount);
  const current = headCountLines(business.currentYearHeadCount);
  const line8 = base?.fullTimeEquivalents ?? 0;
  const line16 = current.fullTimeEquivalents;
  return { base, current, line8, line16, line17: netIncrease(line16, line8) };
}

/*
 * Items A to C and lines 1 to 21. "If no, stop" (item A); an excluded
 * business that is not a small business is not a qualified taxpayer
 * (::g-excluded-businesses::b01) and stops after item C (QUESTIONS.md); "If
 * the amount on line 17 is zero or less, stop, you do not qualify"; with no
 * qualified employee, line 19 has no denominator and the form stops at 18.
 */
export function ownCreditLines(business: NewEmploymentBusiness): OwnCreditLines {
  if (!business.tentativeCreditReservationForAll) {
    return { lineA: "no", worksheet: [], stop: "no_reservation", generated: 0 };
  }
  const seal = isSealBusiness(business);
  const items = {
    lineA: "yes" as const,
    lineB: seal ? ("yes" as const) : ("no" as const),
    lineC: business.principalBusinessActivityCode,
  };
  if (!isQualifiedTaxpayer(business)) {
    return { ...items, worksheet: [], stop: "excluded_business", generated: 0 };
  }
  /*
   * Relocating business: non-small, non-SEAL businesses must provide each
   * employee at previous California location(s) a comparable written offer of
   * employment at the new DGA location (R&TC 17053.73(a)(4);
   * ca-3554-booklet-2025::sec::relocating-businesses::b01).
   */
  if (
    business.relocatedToDgaWithoutComparableOffers === true &&
    !seal &&
    !isSmallBusiness(business)
  ) {
    return { ...items, worksheet: [], stop: "relocated_without_offers", generated: 0 };
  }
  if (isUnresolvedRollupCode(business) && !isSmallBusiness(business)) {
    return { ...items, worksheet: [], gap: UNRESOLVED_ROLLUP_CODE, generated: 0 };
  }
  const part = { ...items, baseYear: business.baseYear, ...partI(business) };
  if (part.line17 <= 0) return { ...part, worksheet: [], stop: "no_net_increase", generated: 0 };
  const floor = seal ? SEAL_QUALIFIED_WAGE_FLOOR : QUALIFIED_WAGE_FLOOR;
  const employees = business.qualifiedEmployees.filter((each) => countsIn2025(each, floor));
  const line18 = employees.length;
  if (line18 === 0) {
    return { ...part, line18, worksheet: [], stop: "no_qualified_employee", generated: 0 };
  }
  const worksheet = worksheetRows(employees, floor);
  const line19 = applicablePercentage(part.line17, line18);
  const line20 = tentativeCredit(worksheet.map((row) => row.credit));
  const line21 = creditGenerated(line20, line19);
  return { ...part, line18, line19, line20, line21, worksheet, generated: line21 };
}
