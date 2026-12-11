/*
 * Pure preprocessing pass inside evaluateScenario(): turns raw `prior_year_return.*`
 * facts (extracted from last year's return PDF) into the existing 2025 engine
 * fact keys via deterministic worksheets.
 *
 * Explicit 2025 facts always win; carryover keys that trigger a 2025 form's
 * `mustFile` resolver are emitted only when > 0 / applicable; mutable 2025
 * facts (address, filing status, dependents, occupation) stay on
 * `prior_year_return.form_1040` for Cade to confirm via the workpaper.
 */

import {
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearForm1040FactValue,
  type PriorYearScheduleAFactValue,
  type TaxFactRow,
} from "../../facts/index.js";
import type { DerivedPriorYearFact, EmitContext } from "./emitContext.js";
import { resolveCalifornia } from "./resolveCalifornia.js";
import {
  resolveFederalAmt,
  resolveFederalCarryovers,
  resolveFederalCore,
  resolveStateRefundBaseline,
} from "./resolveFederal.js";

export type { DerivedPriorYearFact } from "./emitContext.js";

export interface ResolvedPriorYearFacts {
  /** Input facts plus newly derived prior-year facts (explicit facts win). */
  facts: TaxFactRow[];
  /** Only the derived rows added by this pass, for auditability and the workpaper. */
  derived: DerivedPriorYearFact[];
  warnings: string[];
}

/* Input facts are already superseded (one row per key). */
export function resolvePriorYearFacts(facts: TaxFactRow[]): ResolvedPriorYearFacts {
  const byKey = new Map<string, TaxFactRow>(facts.map((fact) => [fact.key, fact]));
  const anchor = facts.find((fact) => fact.key.startsWith("prior_year_return."));
  if (!anchor) return { facts, derived: [], warnings: [] };

  const ctx: EmitContext = {
    existingKeys: new Set(facts.map((fact) => fact.key)),
    template: { userId: anchor.userId, taxYear: anchor.taxYear, createdAt: anchor.createdAt },
    derived: [],
    rows: [],
    warnings: [],
  };

  const form1040 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form1040)?.value as
    PriorYearForm1040FactValue | undefined;
  const schedA = byKey.get(PRIOR_YEAR_RETURN_KEYS.scheduleA)?.value as
    PriorYearScheduleAFactValue | undefined;

  if (form1040) resolveFederalCore(ctx, byKey, form1040);
  resolveStateRefundBaseline(ctx, form1040, schedA);
  resolveFederalCarryovers(ctx, byKey, form1040);
  resolveFederalAmt(ctx, byKey, form1040);
  resolveCalifornia(ctx, byKey);

  return {
    facts: ctx.rows.length > 0 ? [...facts, ...ctx.rows] : facts,
    derived: ctx.derived,
    warnings: ctx.warnings,
  };
}
