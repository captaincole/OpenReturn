/* Shared emitters for prior-year fact derivation: explicit 2025 facts always win. */

import type { TaxFactRow } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { shareAsRead } from "./carriedAmounts.js";
import { isSplit, type FilersChange } from "./filers.js";

export interface DerivedPriorYearFact {
  key: string;
  category: string;
  value: unknown;
  sourceNote: string;
}

export interface EmitContext {
  existingKeys: Set<string>;
  /* This year's facts as recorded, by key. */
  stated: ReadonlyMap<string, TaxFactRow>;
  /* A share stated in a shape the forms do not read, as they read it; undefined: not a share yet. */
  restated: Map<string, unknown>;
  template: Pick<TaxFactRow, "userId" | "taxYear" | "createdAt">;
  derived: DerivedPriorYearFact[];
  rows: TaxFactRow[];
  warnings: string[];
  filers: FilersChange;
  /* The amounts one of the two spouses carries, with no stated share for this filer. */
  unstated: DerivedPriorYearFact[];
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

/*
 * An amount that belongs to a person (a carryover, a payment), not a fact about
 * last year's return. When the two divide it, it waits for this filer's share.
 */
export function emitShare(
  ctx: EmitContext,
  category: string,
  key: string,
  value: unknown,
  sourceNote: string,
  isDivided = isSplit(ctx.filers),
): void {
  if (value === undefined) return;
  if (ctx.existingKeys.has(key)) {
    const stated = ctx.stated.get(key)?.value;
    const share = shareAsRead(value, stated);
    if (share === undefined && !isDivided) return;
    if (share !== stated) ctx.restated.set(key, share);
    if (share !== undefined) return;
  }
  if (isDivided) ctx.unstated.push({ key, category, value, sourceNote });
  else emit(ctx, category, key, value, sourceNote);
}

export function emitPositive(
  ctx: EmitContext,
  category: string,
  key: string,
  amount: number | undefined,
  sourceNote: string,
  isDivided = isSplit(ctx.filers),
): void {
  if (amount !== undefined && amount > 0) {
    emitShare(ctx, category, key, roundDollars(amount), sourceNote, isDivided);
  }
}
