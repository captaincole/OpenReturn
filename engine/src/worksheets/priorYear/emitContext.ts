/* Shared emitter for prior-year fact derivation: explicit 2025 facts always win. */

import type { TaxFactRow } from "../../facts/index.js";
import { roundDollars } from "../../money.js";

export interface DerivedPriorYearFact {
  key: string;
  category: string;
  value: unknown;
  sourceNote: string;
}

export interface EmitContext {
  existingKeys: Set<string>;
  template: Pick<TaxFactRow, "userId" | "taxYear" | "createdAt">;
  derived: DerivedPriorYearFact[];
  rows: TaxFactRow[];
  warnings: string[];
}

export function emit(
  ctx: EmitContext,
  category: string,
  key: string,
  value: unknown,
  sourceNote: string,
): void {
  if (value === undefined || ctx.existingKeys.has(key)) return;
  ctx.existingKeys.add(key);
  ctx.derived.push({ key, category, value, sourceNote });
  ctx.rows.push({
    id: `prior-year-derived-${key}`,
    userId: ctx.template.userId,
    taxYear: ctx.template.taxYear,
    category,
    key,
    value,
    sourceNote,
    createdAt: ctx.template.createdAt,
  });
}

export function emitPositive(
  ctx: EmitContext,
  category: string,
  key: string,
  amount: number | undefined,
  sourceNote: string,
): void {
  if (amount !== undefined && amount > 0) {
    emit(ctx, category, key, roundDollars(amount), sourceNote);
  }
}
