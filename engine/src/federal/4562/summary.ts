/*
 * Part I across the return's activities. "The limitations on lines 5 and 11
 * apply to the taxpayer, and not to each separate business or activity ...
 * enter 'Summary' at the top of Part I of the separate Form 4562 you are
 * completing for the total amounts from all businesses or activities ... On
 * line 12 of the Form 4562 you prepare for each separate business or activity,
 * enter the amount allocated to the business or activity from the 'Summary'"
 * (irs-4562-inst-2025::sec::line-12::b01; cfr-26-2025::sec::s1.179-2::a). The
 * activity scope (facts/kinds/activitiesOnReturn.ts) gives each activity its
 * line 12, so Schedules C and E read the same amount as its Form 4562.
 */

import type { BusinessFactValue, RentalFactValue, ScopedDepreciation } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { placedIn2025 } from "./assets.js";
import { withAllowedSection179 } from "./eligibility.js";
import { partVFigures } from "./partV.js";
import { section179Applies, section179Figures, type Section179Figures } from "./section179.js";

export const ALLOCATIONS_DIFFER =
  'The section 179 amounts allocated to the activities do not add up to line 12 of the "Summary" Form 4562 (irs-4562-inst-2025::sec::line-12::b01).';

/* One activity of the return with its depreciation answers. */
export interface Section179Part {
  key: string;
  depreciation: ScopedDepreciation;
}

/* An activity's line 12: an amount, undefined while an answer waits, or a gap with its reason. */
export type Section179Share = NonNullable<ScopedDepreciation["section179Summary"]>;

/* The activities with a section 179 deduction or carryover. */
export const section179Claimants = (parts: readonly Section179Part[]) =>
  parts.filter((part) => section179Applies(part.depreciation));

/*
 * What one activity puts into the Summary: its line 6 and line 7 elections
 * (none when line 5 is zero, "skip lines 6 through 11") and its carryover.
 */
function claimOf(depreciation: ScopedDepreciation, line5IsZero: boolean): number {
  const allowed = withAllowedSection179(depreciation);
  const own = (allowed.assets ?? []).filter(
    (asset) => !asset.listedProperty && placedIn2025(asset),
  );
  const elected = line5IsZero
    ? 0
    : roundDollars(
        sum(...own.map((asset) => asset.section179Elected), partVFigures(allowed).line29),
      );
  return elected + (roundDollars(allowed.section179Carryover) ?? 0);
}

/*
 * Each activity's line 12. One activity takes all of it. When the Summary line
 * 12 is the activities' elections and carryovers in full, each takes its own;
 * when a limit cuts it, the taxpayer allocates it ("you may allocate your
 * allowable section 179 expense deduction among them"), and each activity
 * states its part (section179Allocation).
 */
function sharesOf(figures: Section179Figures, claimants: Section179Part[]): Section179Share[] {
  const total = figures.line12;
  const gap = figures.gap ?? figures.line7Gap;
  if (gap !== undefined) return claimants.map(() => ({ line12: undefined, gap }));
  if (total === undefined) return claimants.map(() => ({ line12: undefined }));
  if (claimants.length === 1) return [{ line12: total }];
  if (total === 0) return claimants.map(() => ({ line12: 0 }));
  const claims = claimants.map((part) => claimOf(part.depreciation, figures.line5 === 0));
  if (sum(...claims) === total) return claims.map((line12) => ({ line12 }));
  const allocations = claimants.map((part) => roundDollars(part.depreciation.section179Allocation));
  if (allocations.includes(undefined)) return claimants.map(() => ({ line12: undefined }));
  if (sum(...allocations) !== total)
    return claimants.map(() => ({ line12: undefined, gap: ALLOCATIONS_DIFFER }));
  return allocations.map((line12) => ({ line12 }));
}

/* Each activity with a section 179 deduction or carryover, and its line 12. */
export function section179Shares(parts: readonly Section179Part[]): Map<string, Section179Share> {
  const claimants = section179Claimants(parts);
  if (claimants.length === 0) return new Map();
  const shares = sharesOf(section179Figures(parts.map((part) => part.depreciation)), claimants);
  return new Map(claimants.map((part, index) => [part.key, shares[index]]));
}

type Stated<V> = ReadonlyArray<{ key: string; value: V }>;

/*
 * The return's section 179 scope on each activity's depreciation: a rental is
 * marked as one (its section 212 and lessor answers, eligibility.ts), and each
 * activity with a deduction or carryover gets its line 12.
 */
export function section179Scope(
  businesses: Stated<BusinessFactValue>,
  rentals: Stated<RentalFactValue>,
): Map<string, Pick<ScopedDepreciation, "rental" | "section179Summary">> {
  const parts: Array<Section179Part & { rental?: ScopedDepreciation["rental"] }> = [
    ...businesses.flatMap(({ key, value }) =>
      value.depreciation ? [{ key, depreciation: value.depreciation }] : [],
    ),
    ...rentals.flatMap(({ key, value }) => {
      if (!value.depreciation) return [];
      const rental = { tradeOrBusiness: value.tradeOrBusiness };
      return [{ key, rental, depreciation: { ...value.depreciation, rental } }];
    }),
  ];
  const shares = section179Shares(parts);
  return new Map(
    parts.map(({ key, rental }) => {
      const share = shares.get(key);
      return [
        key,
        { ...(rental ? { rental } : {}), ...(share ? { section179Summary: share } : {}) },
      ];
    }),
  );
}
