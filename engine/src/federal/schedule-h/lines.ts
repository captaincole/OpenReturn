import type { HouseholdEmployee, ScheduleHFilingInfo } from "./filingInfo.js";

/* Schedule H line A: 2025 cash-wage threshold for one household employee. */
export const HOUSEHOLD_WAGE_THRESHOLD = 2800;

/* Line 5: Additional Medicare Tax withholding on wages over this, per employee. */
export const ADDITIONAL_MEDICARE_WITHHOLDING_THRESHOLD = 200000;

/*
 * Line 1: "If you paid any household employee cash wages of more than $176,100 in
 * 2025, include on line 1 only the first $176,100 of that employee's cash wages"
 * (irs-1040sh-inst-2025::sec::line-1::b01). W-2 box 3 never holds more; the cap
 * guards a box 3 stated above it.
 */
export const SOCIAL_SECURITY_WAGE_BASE = 176100;

type Info = ScheduleHFilingInfo;

export const line1Wages = (employee: HouseholdEmployee): number =>
  Math.min(employee.socialSecurityWages, SOCIAL_SECURITY_WAGE_BASE);

export function paysLineA(employee: HouseholdEmployee): boolean {
  return Math.max(employee.socialSecurityWages, employee.medicareWages) >= HOUSEHOLD_WAGE_THRESHOLD;
}

export const lineAEmployees = (info: Info): HouseholdEmployee[] =>
  (info.householdEmployees ?? []).filter(paysLineA);

export const lineA = (info: Info): boolean | undefined =>
  info.householdEmployees ? lineAEmployees(info).length > 0 : undefined;

export const lineB = (info: Info): boolean | undefined =>
  lineA(info) === false
    ? (info.householdEmployees ?? []).some((employee) => employee.federalTaxWithheld > 0)
    : undefined;

export const lineC = (info: Info): boolean | undefined =>
  lineB(info) === false ? info.householdPaid1000InAQuarter : undefined;

export const partI = (info: Info): boolean => lineA(info) === true;
export const lines7to9 = (info: Info): boolean => lineA(info) === true || lineB(info) === true;

/* Line 9 Yes: "Go to line 10", Part II (FUTA tax). */
export const line9 = (info: Info): boolean | undefined =>
  lines7to9(info) ? info.householdPaid1000InAQuarter : undefined;

/* Parts II and III: line C Yes ("Skip lines 1–9 and go to line 10") or line 9 Yes. */
export const futaApplies = (info: Info): boolean => lineC(info) === true || line9(info) === true;
