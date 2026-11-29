/*
 * The section 163(j) amounts of one K-1, for Form 8990 Schedules A and B: the
 * boxes as printed (excess business interest expense, excess taxable income,
 * excess business interest income) and the partnership's carried excess
 * business interest expense, the taxpayer's Form 8990 answer
 * (businessInterestLimit.ts partnershipCarryforwards). The loss limits never change
 * them: none is a loss or a deduction this year (itemTypes.ts).
 */

import { sum } from "../../money.js";
import { partnershipRow, type PartnershipRow } from "../8990/lines.js";
import type { ItemType } from "./itemTypes.js";
import { entityTitle, type PassThroughEntity } from "./items.js";

const amountOf = (entity: PassThroughEntity, type: ItemType) =>
  sum(...entity.items.filter((item) => item.type === type).map((item) => item.amount));

/* A section 163(j) box printed STMT: the amount is on a statement the K-1 fact does not hold. */
export function section163jStatementOnly(entity: PassThroughEntity): boolean {
  return entity.items.some(
    (item) =>
      (item.type === "excess_business_interest_expense" ||
        item.type === "excess_taxable_income" ||
        item.type === "excess_business_interest_income") &&
      item.amount === undefined,
  );
}

/*
 * The partnership's Schedule A line 43 row (irs-8990-inst-2025::sec::part-i::b01
 * to ::b03): box 13 code K in column (c), the carried amount in (d),
 * box 20 codes AE and AF in (f) and (g). Undefined for another kind of K-1, or
 * a partnership with none of them.
 */
export function partnershipRowOf(entity: PassThroughEntity): PartnershipRow | undefined {
  if (entity.form !== "1065") return undefined;
  const inputs = {
    currentExcessExpense: amountOf(entity, "excess_business_interest_expense"),
    priorCarryforward: sum(entity.excessBusinessInterestCarryforward),
    excessTaxableIncome: amountOf(entity, "excess_taxable_income"),
    excessInterestIncome: amountOf(entity, "excess_business_interest_income"),
  };
  const any = Object.values(inputs).some((amount) => amount > 0);
  return any ? partnershipRow(inputs) : undefined;
}

/* The S corporation's Schedule B line 45 row: box 17 codes AA and AB (irs-8990-inst-2025::sec::schedule-b-summary-of-s::b01). */
export interface SCorporationRow {
  excessTaxableIncome: number;
  excessInterestIncome: number;
}

export function sCorporationRowOf(entity: PassThroughEntity): SCorporationRow | undefined {
  if (entity.form !== "1120-S") return undefined;
  const row = {
    excessTaxableIncome: amountOf(entity, "excess_taxable_income"),
    excessInterestIncome: amountOf(entity, "excess_business_interest_income"),
  };
  return row.excessTaxableIncome > 0 || row.excessInterestIncome > 0 ? row : undefined;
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
  if (row === undefined || row.treatedAsPaid === 0) return undefined;
  return `${entityTitle(entity)}: $${row.treatedAsPaid} of excess business interest expense is treated as paid this year (Form 8990 Schedule A column (h)); its deduction on Schedule E Part II is not modeled.`;
}
