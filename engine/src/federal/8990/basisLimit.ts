/*
 * Excess business interest expense and the partner's basis (law audit
 * 8990-F30). "Deductible business interest expense and excess business
 * interest expense are subject to section 704(d)" (cfr-26-2025::sec::s1.163(j)-6::h-1):
 * the basis the Partner's Basis Worksheet leaves for losses is shared among
 * the loss classes, this year's excess business interest expense among them,
 * and the part above it is negative section 163(j) expense, suspended and
 * left out of Schedule A column (c) (irs-8990-inst-2025::sec::part-i::b01).
 *
 * The worksheet (passThrough/partnerBasis.ts) does not take the excess
 * business interest expense as a loss class. So the row is figured with the
 * worksheet run without it: when line 14 covers the year's losses and the
 * excess business interest expense together, nothing is suspended and the
 * column holds the K-1's amount. Otherwise the split is a named gap; while
 * the worksheet waits for an answer (the basis at the start of the year), the
 * row waits for it.
 */

import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { sum } from "../../money.js";
import { entityTitle, type PassThroughEntity } from "../passThrough/items.js";
import { figurePartnerBasis } from "../passThrough/partnerBasis.js";

/* What the basis does to column (c): nothing, wait for these facts, or a gap. */
export type BasisHold = { kind: "waits"; factKeys: string[] } | { kind: "gap"; reason: string };

export function basisHoldOf(
  entity: PassThroughEntity,
  excessExpense: number,
): BasisHold | undefined {
  if (!isPartnershipK1Form(entity.form) || excessExpense <= 0) return undefined;
  const items = entity.items.filter((item) => item.type !== "excess_business_interest_expense");
  const worksheet = figurePartnerBasis({ ...entity, items });
  if (worksheet.kind === "waiting") return { kind: "waits", factKeys: worksheet.factKeys };
  if (worksheet.kind === "unsupported") return { kind: "gap", reason: worksheet.reason };
  const { lines, rows } = worksheet.figures;
  const losses = sum(...rows.map((row) => row.current + row.carriedIn));
  if (lines.line14 >= sum(losses, excessExpense)) return undefined;
  return {
    kind: "gap",
    reason: `${entityTitle(entity)}: the partner's basis does not cover the year's losses and the $${excessExpense} of excess business interest expense; the part section 704(d) suspends is negative section 163(j) expense (26 CFR 1.163(j)-6(h)), which Schedule A column (c) leaves out and the engine does not split.`,
  };
}
