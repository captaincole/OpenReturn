/*
 * W-2s the taxpayer issued as a household employer (Schedule H), not the taxpayer's own wages.
 * Boxes 3 and 5 already exclude exempt wages (e.g. paid to a spouse or parent), so Schedule H reads them directly.
 *
 * Schedule H Part II (FUTA tax) needs answers no W-2 prints: each employee's cash
 * wages for FUTA, the state unemployment accounts, and two yes/no questions. They
 * are stated answers (no official document holds them).
 */

import type { FactsView } from "../../types.js";
import type { TaxFactRow } from "../rows.js";

export interface HouseholdEmployeeFactValue {
  employeeName: string;
  /* W-2 box b. */
  employerEin: string;
  box1?: number; // Wages, tips, other compensation
  box2?: number; // Federal income tax withheld
  box3: number; // Social security wages
  box4?: number; // Social security tax withheld (employee share)
  box5: number; // Medicare wages and tips
  box6?: number; // Medicare tax withheld (employee share)
}

/*
 * Schedule H lines 15 and 20: one household employee's cash wages for FUTA
 * (irs-1040sh-inst-2025::sec::line-15::b01). One fact for every household
 * employee, a W-2 or not ("including employees paid less than $1,000"). An
 * employee with a household W-2 uses the W-2's slug, so the engine can ask for it.
 */
export interface HouseholdFutaEmployeeFactValue {
  employeeName: string;
  /*
   * Cash wages paid in 2025: check, money order and cash in place of noncash items,
   * not food, lodging or other noncash items (specific-instructions::b03). The whole
   * amount: the engine takes the first $7,000.
   */
  cashWages: number;
  /* "Your spouse. Your child who was under age 21. Your parent." (line-15::b01): no FUTA wages. */
  familyMemberExempt: boolean;
}

/* The two-letter codes line 13 and Worksheet 2 list (worksheet-1-credit-for-late-contributions::b02, b04). */
export const UNEMPLOYMENT_STATES = [
  "AK", "AL", "AR", "AZ", "CA", "CO", "CT", "DC", "DE", "FL", "GA", "HI", "IA", "ID",
  "IL", "IN", "KS", "KY", "LA", "MA", "MD", "ME", "MI", "MN", "MO", "MS", "MT", "NC",
  "ND", "NE", "NH", "NJ", "NM", "NV", "NY", "OH", "OK", "OR", "PA", "RI", "SC", "SD",
  "TN", "TX", "UT", "VA", "VT", "WA", "WI", "WV", "WY", "PR", "VI",
] as const; // prettier-ignore
export type UnemploymentState = (typeof UNEMPLOYMENT_STATES)[number];

/* Line 17 columns (c) and (d): the rate the state gave, and the period it covers. */
export interface StateExperienceRate {
  /* A decimal: 0.034 for 3.4%. */
  rate: number;
  /* ISO dates (YYYY-MM-DD). */
  from: string;
  to: string;
}

/*
 * One state unemployment account for 2025, one rate period: "If you were given a
 * rate for only part of the year, or the rate changed during the year, you must
 * complete a separate line for each rate period" (irs-1040sh-inst-2025::sec::line-17::b01).
 */
export interface StateUnemploymentFactValue {
  state: UnemploymentState;
  /* Line 17 column (b): wages taxable under the state act (with a 0% rate, the wages it would tax). */
  taxableWages: number;
  /* Absent: the state gave no experience rate (columns (c) to (g) stay blank). */
  experienceRate?: StateExperienceRate;
  /* Line 14, line 17 column (h): contributions paid for 2025 by April 15, 2026 (part-ii::b02 defines them). */
  contributionsPaid: number;
  /* Worksheet 1 line 4: contributions for 2025 paid after April 15, 2026. Absent: none. */
  contributionsPaidLate?: number;
  /*
   * Worksheet 2 line 3: the FUTA taxable wages subject to this state's law, not the
   * state wages (worksheet-1-credit-for-late-contributions::b03). Needed only in a
   * credit reduction state.
   */
  futaWagesInState?: number;
}

export const HOUSEHOLD_EMPLOYMENT_KEYS = {
  /* Schedule H line C / line 9: $1,000+ cash wages in any quarter of 2024 or 2025. Yes means FUTA. */
  paid1000InAQuarter: "household_employment.paid_1000_in_a_quarter",
  /* Line 11: all state unemployment contributions for 2025 paid by April 15, 2026. */
  stateContributionsPaidOnTime: "household_employment.state_contributions_paid_by_april_15",
  /* Line 12: all wages taxable for FUTA were also taxable for the state's unemployment tax. */
  futaWagesAllStateTaxable: "household_employment.futa_wages_all_state_taxable",
  /*
   * Asked only when Part II applies and no state account is recorded: did the
   * employer pay contributions to any state unemployment fund for 2025? No means
   * Section B with no line 17 row (no credit).
   */
  paidStateUnemployment: "household_employment.paid_state_unemployment",
} as const;

/* The kind of each fact below, named as a pending answer while no fact of the kind exists. */
export const HOUSEHOLD_FUTA_EMPLOYEE_KIND = "household_employment.futa_employee";
export const STATE_UNEMPLOYMENT_KIND = "household_employment.state_unemployment";

const HH_CATEGORY = "household_employment";
const HH_KEY_RE = /^employee\.([^.]+)\.household_w2$/;
const FUTA_EMPLOYEE_PREFIX = `${HOUSEHOLD_FUTA_EMPLOYEE_KIND}.`;
const STATE_UNEMPLOYMENT_PREFIX = `${STATE_UNEMPLOYMENT_KIND}.`;

export function makeHouseholdEmployeeFactKey(employeeSlug: string): string {
  return `employee.${employeeSlug}.household_w2`;
}

export function isHouseholdEmployeeFactKey(key: string): boolean {
  return HH_KEY_RE.test(key);
}

/* The slug of a household W-2 key: "employee.<slug>.household_w2". */
export function householdEmployeeSlugOf(key: string): string {
  return key.split(".")[1] ?? "";
}

export function isHouseholdEmployeeFact(fact: TaxFactRow): boolean {
  return fact.category === HH_CATEGORY && HH_KEY_RE.test(fact.key);
}

export function getHouseholdEmployeeFacts(facts: FactsView): HouseholdEmployeeFactValue[] {
  return facts
    .byCategory(HH_CATEGORY)
    .filter(isHouseholdEmployeeFact)
    .map((fact) => fact.value as HouseholdEmployeeFactValue);
}

/* One slug after a prefix, with no further dot. */
const isSlugKey = (key: string, prefix: string): boolean =>
  key.startsWith(prefix) && key.length > prefix.length && !key.slice(prefix.length).includes(".");

export function makeHouseholdFutaEmployeeFactKey(employeeSlug: string): string {
  return `${FUTA_EMPLOYEE_PREFIX}${employeeSlug}`;
}

export function isHouseholdFutaEmployeeFactKey(key: string): boolean {
  return isSlugKey(key, FUTA_EMPLOYEE_PREFIX);
}

export function makeStateUnemploymentFactKey(accountSlug: string): string {
  return `${STATE_UNEMPLOYMENT_PREFIX}${accountSlug}`;
}

export function isStateUnemploymentFactKey(key: string): boolean {
  return isSlugKey(key, STATE_UNEMPLOYMENT_PREFIX);
}
