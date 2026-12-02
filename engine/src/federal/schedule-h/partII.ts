/*
 * Schedule H Part II, federal unemployment (FUTA) tax: the questions on lines 10
 * to 12, Section A (lines 13 to 16) and Section B (lines 17 to 24, with
 * Worksheets 1 and 2). Pure arithmetic; block ids are in irs-1040sh-inst-2025.
 */

import type { UnemploymentState } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import type { HouseholdFutaEmployee, StateUnemploymentRow } from "./filingInfo.js";
import {
  creditReductionRows,
  worksheet1,
  worksheet2Of,
  type Worksheet1,
  type Worksheet2,
} from "./worksheets.js";

/* "The FUTA tax applies to the first $7,000 you pay to each employee" (part-ii::b01). */
export const FUTA_WAGE_BASE = 7000;
/* Line 21: "Multiply line 20 by 6.0% (0.06)" (line-21::b01). */
export const FUTA_RATE = 0.06;
/* Line 22 and column (e): the 5.4% credit (line-22::b01, part-ii::b01). */
export const STATE_CREDIT_RATE = 0.054;
/* Line 16: "Multiply the wages on line 15 by 0.6% (0.006)" (line-16::b01). */
export const NET_FUTA_RATE = 0.006;
/* Line 17 prints two rows; more go on a statement "using the same format" (line-17::b01). */
export const LINE_17_ROWS = 2;

/*
 * Worksheet 2's "Reduction Rate" column for 2025: every state not listed is 0.000
 * (worksheet-1-credit-for-late-contributions::b04).
 */
export const CREDIT_REDUCTION_RATES: Partial<Record<UnemploymentState, number>> = {
  CA: 0.012,
  VI: 0.045,
};

export const creditReductionRate = (state: UnemploymentState): number =>
  CREDIT_REDUCTION_RATES[state] ?? 0;

export const isCreditReductionState = (state: UnemploymentState): boolean =>
  creditReductionRate(state) > 0;

/*
 * Lines 15 and 20: the first $7,000 of each employee's cash wages, none for a
 * spouse, a child under 21 or a parent (line-15::b01, line-20::b01). Cents are
 * kept while adding; the total is rounded.
 */
export function futaWages(employees: readonly HouseholdFutaEmployee[]): number {
  const counted = employees.map((employee) =>
    employee.familyMemberExempt ? 0 : Math.min(FUTA_WAGE_BASE, atLeast(0, employee.cashWages)),
  );
  return roundDollars(sum(...counted));
}

/* The states the accounts name, once each, in the order recorded. */
export const statesOf = (rows: readonly StateUnemploymentRow[]): UnemploymentState[] => [
  ...new Set(rows.map((row) => row.state)),
];

/*
 * Line 10: "Did you pay unemployment contributions to only one state? If you paid
 * contributions to a credit reduction state, see instructions and check 'No'"
 * (irs-1040sh-face-2025::sec::face-part-ii::b01).
 */
export function line10(rows: readonly StateUnemploymentRow[]): boolean {
  const states = statesOf(rows);
  return states.length === 1 && !states.some(isCreditReductionState);
}

export const lateContributions = (rows: readonly StateUnemploymentRow[]): number =>
  sum(...rows.map((row) => row.contributionsPaidLate));

/*
 * Line 11: all contributions paid by April 15, 2026 (lines-10-through-12::b01).
 * A contribution recorded as paid after that date makes it No.
 */
export const line11 = (
  rows: readonly StateUnemploymentRow[],
  stated: boolean | undefined,
): boolean | undefined => (lateContributions(rows) > 0 ? false : stated);

export type Section = "A" | "B";

/* "If you checked the 'Yes' box on all the lines above, complete Section A ... 'No' box on any ... Section B." */
export function sectionOf(answers: readonly (boolean | undefined)[]): Section | undefined {
  if (answers.some((answer) => answer === false)) return "B";
  return answers.every((answer) => answer === true) ? "A" : undefined;
}

/* Section A, lines 13 to 16. */
export interface SectionA {
  line13: UnemploymentState;
  line14: number;
  line15: number;
  line16: number;
}

export function sectionA(
  rows: readonly StateUnemploymentRow[],
  employees: readonly HouseholdFutaEmployee[],
): SectionA | undefined {
  const state = rows[0]?.state;
  if (state === undefined) return undefined;
  const line15 = futaWages(employees);
  return {
    line13: state,
    // line-14::b01: "the total of contributions ... you paid to your state unemployment fund for 2025".
    line14: roundDollars(sum(...rows.map((row) => row.contributionsPaid))),
    line15,
    line16: roundDollars(line15 * NET_FUTA_RATE),
  };
}

/* One printed row of line 17. Columns (e) to (g) only with a rate under 5.4%. */
export interface Line17Row {
  state: UnemploymentState;
  taxableWages: number;
  periodFrom?: string;
  periodTo?: string;
  rate?: number;
  colE?: number;
  colF?: number;
  colG?: number;
  contributions: number;
}

/*
 * line-17::b01: "You must complete columns (a), (b), and (h), even if you weren't
 * given an experience rate. If you were given an experience rate of 5.4% or
 * higher, you must also complete columns (c) and (d). If you were given a rate of
 * less than 5.4%, you must complete all columns." Column (g): "Subtract col. (f)
 * from col. (e). If zero or less, enter -0-" (form face), from the rounded columns.
 */
export function line17Row(row: StateUnemploymentRow): Line17Row {
  const taxableWages = roundDollars(row.taxableWages);
  const printed: Line17Row = {
    state: row.state,
    taxableWages,
    contributions: roundDollars(row.contributionsPaid),
  };
  const given = row.experienceRate;
  if (given === undefined) return printed;
  const withRate = { ...printed, periodFrom: given.from, periodTo: given.to, rate: given.rate };
  if (given.rate >= STATE_CREDIT_RATE) return withRate;
  const colE = roundDollars(taxableWages * STATE_CREDIT_RATE);
  const colF = roundDollars(taxableWages * given.rate);
  return { ...withRate, colE, colF, colG: atLeast(0, colE - colF) };
}

/* Section B, lines 17 to 24. Undefined lines 23 and 24 wait for Worksheet 2's wages. */
export interface SectionB {
  rows: Line17Row[];
  line18g: number;
  line18h: number;
  line19: number;
  line20: number;
  line21: number;
  line22: number;
  worksheet1?: Worksheet1;
  worksheet2?: Worksheet2;
  line23Box: boolean;
  line23?: number;
  line24?: number;
}

export function sectionB(
  accounts: readonly StateUnemploymentRow[],
  employees: readonly HouseholdFutaEmployee[],
): SectionB {
  const rows = accounts.map(line17Row);
  // line-18::b01: "Add the amounts in columns (g) and (h) separately" (every row, the statement's too).
  const line18g = sum(...rows.map((row) => row.colG));
  const line18h = sum(...rows.map((row) => row.contributions));
  const line19 = line18g + line18h;
  const line20 = futaWages(employees);
  const line21 = roundDollars(line20 * FUTA_RATE);
  const line22 = roundDollars(line20 * STATE_CREDIT_RATE);
  const late = lateContributions(accounts) > 0;
  const creditReduction = statesOf(accounts).some(isCreditReductionState);
  const first = worksheet1(line19, line22, lateContributions(accounts));
  const credit = late ? first.line8 : Math.min(line19, line22);
  const reductions = creditReduction
    ? creditReductionRows(accounts, creditReductionRate)
    : undefined;
  const second = reductions === undefined ? undefined : worksheet2Of(credit, line20, reductions);
  const line23 = creditReduction ? second?.line5 : credit;
  return {
    rows,
    line18g,
    line18h,
    line19,
    line20,
    line21,
    line22,
    worksheet1: late ? first : undefined,
    worksheet2: second,
    line23Box: late || creditReduction,
    line23,
    // line-24 (form face): "Subtract line 23 from line 21".
    line24: line23 === undefined ? undefined : line21 - line23,
  };
}
