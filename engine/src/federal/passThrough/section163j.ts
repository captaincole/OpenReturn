/*
 * The section 163(j) amounts of one K-1, for Form 8990 Schedules A and B: the
 * boxes as printed (excess business interest expense, excess taxable income,
 * excess business interest income) and the partnership's carried excess
 * business interest expense, the taxpayer's Form 8990 answer
 * (businessInterestLimit.ts partnershipCarryforwards). The loss limits never change
 * them: none is a loss or a deduction this year (itemTypes.ts).
 */

import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { sum } from "../../money.js";
import {
  partnershipRow,
  treatedAsPaidUnknown,
  type PartnershipRow,
  type StatementColumn,
} from "../8990/lines.js";
import type { ItemType } from "./itemTypes.js";
import { entityTitle, type PassThroughEntity } from "./items.js";

const amountOf = (entity: PassThroughEntity, type: ItemType) =>
  sum(...entity.items.filter((item) => item.type === type).map((item) => item.amount));

const STATEMENT_COLUMNS: ReadonlyArray<[ItemType, StatementColumn]> = [
  ["excess_business_interest_expense", "excessExpense"],
  ["excess_taxable_income", "excessTaxableIncome"],
  ["excess_business_interest_income", "excessInterestIncome"],
];

/* The section 163(j) boxes printed STMT, by Schedule A or B column: each amount is on a statement the K-1 fact does not hold. */
export function statementColumnsOf(entity: PassThroughEntity): StatementColumn[] {
  return STATEMENT_COLUMNS.filter(([type]) =>
    entity.items.some((item) => item.type === type && item.amount === undefined),
  ).map(([, column]) => column);
}

/* A section 163(j) box printed STMT. */
export function section163jStatementOnly(entity: PassThroughEntity): boolean {
  return statementColumnsOf(entity).length > 0;
}

const withStatement = <Row extends object>(row: Row, columns: StatementColumn[]) =>
  columns.length === 0 ? row : { ...row, statementColumns: columns };

/*
 * The partnership's Schedule A line 43 row (irs-8990-inst-2025::sec::part-i::b01
 * to ::b03): box 13 code K in column (c), the carried amount in (d),
 * box 20 codes AE and AF in (f) and (g). Undefined for another kind of K-1, or
 * a partnership with none of them.
 */
export function partnershipRowOf(entity: PassThroughEntity): PartnershipRow | undefined {
  if (!isPartnershipK1Form(entity.form)) return undefined;
  const amounts = {
    currentExcessExpense: amountOf(entity, "excess_business_interest_expense"),
    priorCarryforward: sum(entity.excessBusinessInterestCarryforward),
    excessTaxableIncome: amountOf(entity, "excess_taxable_income"),
    excessInterestIncome: amountOf(entity, "excess_business_interest_income"),
  };
  const any = Object.values(amounts).some((amount) => amount > 0);
  const statement = statementColumnsOf(entity);
  // A row whose amounts are only on a statement still prints, with those columns a gap (law audit 8990-F19).
  if (!any && statement.length === 0) return undefined;
  // A K-1 with a section 163(j) amount this year comes from a partnership subject to the limit (8990-F7).
  const thisYear =
    statement.length > 0 ||
    sum(amounts.currentExcessExpense, amounts.excessTaxableIncome, amounts.excessInterestIncome) >
      0;
  const exempt =
    amounts.priorCarryforward > 0 && !thisYear
      ? entity.excessBusinessInterestPartnershipExempt
      : false;
  const row = withStatement(
    partnershipRow({
      ...amounts,
      partnershipExempt: exempt === true,
      disposedOfEntirely: entity.holding?.disposedOfEntirely === true,
    }),
    statement,
  );
  return exempt === undefined ? { ...row, exemptUnknown: true } : row;
}

/* The S corporation's Schedule B line 45 row: box 17 codes AA and AB (irs-8990-inst-2025::sec::schedule-b-summary-of-s::b01). */
export interface SCorporationRow {
  excessTaxableIncome: number;
  excessInterestIncome: number;
  statementColumns?: StatementColumn[];
}

export function sCorporationRowOf(entity: PassThroughEntity): SCorporationRow | undefined {
  if (entity.form !== "1120-S") return undefined;
  const row = {
    excessTaxableIncome: amountOf(entity, "excess_taxable_income"),
    excessInterestIncome: amountOf(entity, "excess_business_interest_income"),
  };
  const statement = statementColumnsOf(entity);
  return row.excessTaxableIncome > 0 || row.excessInterestIncome > 0 || statement.length > 0
    ? withStatement(row, statement)
    : undefined;
}

/*
 * Excess business interest expense treated as paid this year (Schedule A
 * column (h)) is the partner's business interest expense this year. No
 * instruction names its line on the return: Schedule E Part II reports a
 * partnership's interest on "a separate line" ("business interest", column
 * (i), irs-1040se-inst-2025::sec::line-28::b02) for debt the partner used to buy
 * the interest, and the engine builds no such row. So the K-1's Schedule E
 * row is a gap that names it, rather than a return without the deduction.
 */
export function treatedAsPaidReason(entity: PassThroughEntity): string | undefined {
  const row = partnershipRowOf(entity);
  if (row !== undefined && treatedAsPaidUnknown(row))
    return `${entityTitle(entity)}: a section 163(j) amount printed STMT leaves the excess business interest expense treated as paid this year (Form 8990 Schedule A column (h)) unknown, and its deduction on Schedule E Part II is not modeled.`;
  if (row === undefined || row.exemptUnknown === true || row.treatedAsPaid === 0) return undefined;
  return `${entityTitle(entity)}: $${row.treatedAsPaid} of excess business interest expense is treated as paid this year (Form 8990 Schedule A column (h)); its deduction on Schedule E Part II is not modeled.`;
}
