/*
 * Excess business interest expense and the partner's basis (law audit
 * 8990-F30). "Deductible business interest expense and excess business
 * interest expense are subject to section 704(d)" (cfr-26-2025::sec::s1.163(j)-6::h-1).
 * The basis the Partner's Basis Worksheet leaves for losses (line 14) is
 * apportioned among the loss classes in proportion (cfr-26-2025::sec::s1.704-1::d-2),
 * and "any excess business interest expense allocated to the partner in the
 * current taxable year, and any excess business interest expense from a prior
 * taxable year that was suspended under section 704(d) (negative section
 * 163(j) expense) shall comprise the same section 704(d) loss class"
 * (::h-1-p2): the worksheet's line 15n, columns A and B
 * (irs-1065k1-inst-2025::sec::line-14::b02, ::b03).
 *
 * The worksheet here (passThrough/partnerBasis.ts) has no line 15n, so it runs
 * without the excess business interest expense and this module apportions
 * line 14 among its losses and line 15n. Column (c) of Schedule A takes this
 * year's part that basis covers, and the rest is negative section 163(j)
 * expense: "Reduce the current year excess business interest expense by the
 * amount of negative section 163(j) expense ... and attach a statement"
 * (irs-8990-inst-2025::sec::part-i::b01, ::b02). Column (d) adds the carried
 * negative expense that basis now covers ("Increase the prior year carryover
 * by the amount of negative section 163(j) expense that is no longer
 * suspended", ::part-i::b02). Within line 15n, the basis goes to this year's
 * amount and the carried amount in proportion (QUESTIONS.md item 16); only
 * their total, column (e), changes a dollar.
 */

import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { prorateDollars, roundDollars, sum } from "../../money.js";
import type { PassThroughEntity } from "../passThrough/items.js";
import { figurePartnerBasis } from "../passThrough/partnerBasis.js";

/* What the basis does to column (c): wait for these facts, or a gap. */
export type BasisHold = { kind: "waits"; factKeys: string[] } | { kind: "gap"; reason: string };

/* Line 15n apportioned: this year's part covered, the carried part freed, and what stays suspended. */
export interface BasisSplit {
  currentAllowed: number;
  carriedFreed: number;
  /* Negative section 163(j) expense at the end of the year: this year's and the carried, not covered. */
  suspended: number;
}

/* The negative section 163(j) expense the holding carries in; 0 with none. */
export const negativeExpenseCarriedIn = (entity: PassThroughEntity): number =>
  roundDollars(entity.holding?.section163j?.negativeExpenseCarriedIn ?? 0);

export function basisLimitOf(
  entity: PassThroughEntity,
  excessExpense: number,
): BasisHold | BasisSplit | undefined {
  const carried = negativeExpenseCarriedIn(entity);
  if (!isPartnershipK1Form(entity.form) || sum(excessExpense, carried) <= 0) return undefined;
  const items = entity.items.filter((item) => item.type !== "excess_business_interest_expense");
  const worksheet = figurePartnerBasis({ ...entity, items });
  if (worksheet.kind === "waiting") return { kind: "waits", factKeys: worksheet.factKeys };
  if (worksheet.kind === "unsupported") return { kind: "gap", reason: worksheet.reason };
  const { lines, rows } = worksheet.figures;
  const losses = sum(...rows.map((row) => row.current + row.carriedIn));
  if (lines.line14 >= sum(losses, excessExpense, carried))
    return { currentAllowed: excessExpense, carriedFreed: carried, suspended: 0 };
  const [, currentAllowed, carriedFreed] = prorateDollars(lines.line14, [
    losses,
    excessExpense,
    carried,
  ]);
  return {
    currentAllowed,
    carriedFreed,
    suspended: excessExpense - currentAllowed + carried - carriedFreed,
  };
}
