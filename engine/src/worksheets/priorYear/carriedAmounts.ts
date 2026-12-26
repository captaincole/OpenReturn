/* The amounts last year's return carries over, in the taxpayer's words. */

import {
  CA_CAPITAL_LOSS_CARRYOVER_KEY,
  CA_NOL_KEYS,
  CA_PAYMENT_KEYS,
  CA_PRIOR_YEAR_AMT_KEYS,
  CAPITAL_LOSS_CARRYOVER_KEYS,
  ESTIMATED_TAX_KEYS,
  INVESTMENT_INTEREST_KEYS,
  NOL_KEYS,
  PRIOR_YEAR_KEYS,
  PRIOR_YEAR_MINIMUM_TAX_KEYS,
  QBI_LOSS_CARRYFORWARD_KEY,
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
  type CaNolCarryoverRow,
  type NolCarryoverRow,
} from "../../facts/index.js";
import { formatDollars, numberOrBlank, sum } from "../../money.js";
import type { DerivedPriorYearFact } from "./emitContext.js";

/* A key with no name here is called by its source: "2024 Schedule A line 5d". */
const NAMES: Readonly<Record<string, string>> = {
  [ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied]: "the federal refund put toward 2025 tax",
  [CA_PAYMENT_KEYS.priorYearOverpaymentApplied]: "the California refund put toward 2025 tax",
  [PRIOR_YEAR_KEYS.federalTax]: "the 2024 federal tax",
  [PRIOR_YEAR_KEYS.federalAgi]: "the 2024 adjusted gross income",
  [PRIOR_YEAR_KEYS.caTax]: "the 2024 California tax",
  [PRIOR_YEAR_KEYS.caAgi]: "the 2024 California adjusted gross income",
  [PRIOR_YEAR_KEYS.caWithholding]: "the California tax withheld in 2024",
  [CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm]: "unused short-term capital losses",
  [CAPITAL_LOSS_CARRYOVER_KEYS.longTerm]: "unused long-term capital losses",
  [CA_CAPITAL_LOSS_CARRYOVER_KEY]: "unused California capital losses",
  "charitable.carryover": "gifts to charity not deducted yet",
  [INVESTMENT_INTEREST_KEYS.disallowedCarryover]: "investment interest not deducted yet",
  [INVESTMENT_INTEREST_KEYS.caDisallowedCarryover]:
    "investment interest not deducted yet in California",
  [NOL_KEYS.carryovers]: "unused net operating losses",
  [CA_NOL_KEYS.priorYearCarryovers]: "unused California net operating losses",
  [QBI_LOSS_CARRYFORWARD_KEY]: "the unused qualified business loss",
  [QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY]: "the unused loss from publicly traded partnerships",
  [PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive]: "unused foreign tax on investment income",
  [PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral]: "unused foreign tax on wages or business income",
  [PRIOR_YEAR_MINIMUM_TAX_KEYS.form6251]: "the 2024 alternative minimum tax",
  [PRIOR_YEAR_MINIMUM_TAX_KEYS.creditCarryforward]: "the unused minimum tax credit",
  [CA_PRIOR_YEAR_AMT_KEYS.amt]: "the 2024 California alternative minimum tax",
  [CA_PRIOR_YEAR_AMT_KEYS.creditCarryover]: "the unused California minimum tax credit",
};

export const nameOfAmount = ({ key, sourceNote }: DerivedPriorYearFact): string =>
  NAMES[key] ?? sourceNote;

type LossRow = Partial<NolCarryoverRow & CaNolCarryoverRow>;

const lossOf = (row: LossRow | undefined) => row?.carryoverTo2025 ?? row?.carryoverFrom2024;

/* One amount: the rows of a net operating loss together, and the tax on last year's Form 6251. */
export function amountOf(value: unknown): number | undefined {
  if (Array.isArray(value)) return sum(...value.map(lossOf));
  const form6251 = value as { line11?: unknown } | null | undefined;
  return numberOrBlank(typeof value === "object" ? form6251?.line11 : value);
}

/*
 * "unused long-term capital losses ($40,000)". Losses of several years are named by
 * year: a part of their total does not say which year's loss it is.
 */
export function amountInWords(fact: DerivedPriorYearFact): string {
  const amount = amountOf(fact.value);
  if (amount === undefined) return nameOfAmount(fact);
  const rows: LossRow[] = Array.isArray(fact.value) ? fact.value : [];
  const byYear = rows.map((row) => `$${formatDollars(lossOf(row) ?? 0)} from ${row.yearOfLoss}`);
  const inDollars = byYear.length > 1 ? byYear.join(", ") : `$${formatDollars(amount)}`;
  return `${nameOfAmount(fact)} (${inDollars})`;
}

/*
 * A share stated as one number, where the form reads rows by year (a net operating
 * loss) or the lines of a form (Form 6251): the whole, or a part of the only row.
 * Undefined when the number does not say which rows or lines are this filer's.
 */
export function shareAsRead(whole: unknown, stated: unknown): unknown {
  if (typeof stated !== "number" || typeof whole !== "object" || stated === 0) return stated;
  if (stated === amountOf(whole)) return whole;
  const [row, ...others] = Array.isArray(whole) ? (whole as LossRow[]) : [];
  if (!row || others.length > 0 || row.excessBusinessLossQbi !== undefined) return undefined;
  const field = row.carryoverTo2025 === undefined ? "carryoverFrom2024" : "carryoverTo2025";
  return [{ ...row, [field]: stated }];
}
