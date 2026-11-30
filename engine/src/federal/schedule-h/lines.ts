import type { HouseholdEmployee, ScheduleHFilingInfo } from "./filingInfo.js";

/* Schedule H line A: 2025 cash-wage threshold for one household employee. */
export const HOUSEHOLD_WAGE_THRESHOLD = 2800;

/* Line 5: Additional Medicare Tax withholding on wages over this, per employee. */
export const ADDITIONAL_MEDICARE_WITHHOLDING_THRESHOLD = 200000;

type Info = ScheduleHFilingInfo;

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
