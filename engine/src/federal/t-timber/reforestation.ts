/*
 * Part IV, Reforestation and Timber Stand Activities: every activity of the
 * year on each qualified timber property (QTP), the totals, and the split of
 * the reforestation expenses between the section 194(b) deduction (line 4a)
 * and the section 194(a) amortization (line 4b).
 */

import type { TimberFact, TimberStandFactValue } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { section194bLimit, standSplit, type StandSplit } from "./lines.js";

/* The paper has seven rows on line 1. */
export const STAND_ROWS_PER_COPY = 7;

export interface StandRow {
  standId: string;
  kind: string;
  acres: number;
  expenditures: number;
}

export interface ReforestationLines {
  rows: StandRow[];
  line2Acres: number;
  line2Expenditures: number;
  line3Acres: number;
  line3Expenses: number;
  /* Lines 4a and 4b: undefined while a section 194(b) property waits for the filing status. */
  line4a?: number;
  line4b?: number;
  /* Each property's split, in the order of the facts. */
  splits?: StandSplit[];
}

/* Line 1: one row per activity, each with its property's stand identifier. */
function rowsOf(stands: ReadonlyArray<TimberStandFactValue>): StandRow[] {
  return stands.flatMap((stand) =>
    stand.activities.map((activity) => ({
      standId: stand.standId,
      kind: activity.kind,
      acres: activity.acres,
      expenditures: roundDollars(activity.expenditures),
    })),
  );
}

/* One property's reforestation expenses: the whole-dollar rows it marks as reforestation. */
export const reforestationOf = (stand: TimberStandFactValue): number =>
  sum(
    ...stand.activities
      .filter((activity) => activity.reforestation)
      .map((activity) => roundDollars(activity.expenditures)),
  );

/*
 * Part IV for every property. Line 2 adds every row; line 3 the rows that are
 * reforestation (line-4a::b02). Line 4a adds each property's deduction, at
 * most the limit for each property (line-4a::b01); line 4b the rest of the
 * properties that amortize.
 */
export function reforestationLines(
  stands: ReadonlyArray<TimberStandFactValue>,
  marriedFilingSeparately: boolean | undefined,
): ReforestationLines {
  const rows = rowsOf(stands);
  const reforestationRows = stands.flatMap((stand) =>
    stand.activities.filter((activity) => activity.reforestation),
  );
  const totals = {
    rows,
    line2Acres: sum(...rows.map((row) => row.acres)),
    line2Expenditures: sum(...rows.map((row) => row.expenditures)),
    line3Acres: sum(...reforestationRows.map((activity) => activity.acres)),
    line3Expenses: sum(...stands.map(reforestationOf)),
  };
  if (marriedFilingSeparately === undefined && needsFilingStatus(stands)) return totals;
  const limit = section194bLimit(marriedFilingSeparately ?? false);
  const splits = stands.map((stand) =>
    standSplit(
      {
        reforestation: reforestationOf(stand),
        elects194b: stand.elects194bDeduction,
        elects194a: stand.elects194aAmortization,
      },
      limit,
    ),
  );
  return {
    ...totals,
    splits,
    line4a: sum(...splits.map((split) => split.expensed)),
    line4b: sum(...splits.map((split) => split.amortized)),
  };
}

/* Whether a property makes line 4a wait for the filing status. */
export const needsFilingStatus = (stands: ReadonlyArray<TimberStandFactValue>): boolean =>
  stands.some((stand) => stand.elects194bDeduction && reforestationOf(stand) > 0);

/* What Schedule 1 line 24d receives from the properties held for investment. */
export type Line24dReceipt =
  | { kind: "none" }
  | { kind: "waits" }
  | { kind: "gap"; reason: string }
  | { kind: "amount"; amount: number; keys: string[] };

const AMORTIZATION_GAP =
  "A qualified timber property held for investment amortizes reforestation costs under section 194(a): the first year's amortization goes on Schedule 1 line 24d through Form 4562 Part VI (irs-pub-225-2025::sec::reforestation-costs::b02, 'enter your deduction in Part VI of Form 4562'), and the engine's Form 4562 is only for a business or rental activity.";

/*
 * Schedule 1 line 24d: "Enter reforestation amortization and expenses"
 * (irs-1040-inst-2025::sec::line-24d::b01), for a property that is not part
 * of a trade or business; a business takes them on its own schedule.
 */
export function line24dReceipt(
  stands: ReadonlyArray<TimberFact<TimberStandFactValue>>,
  lines: ReforestationLines,
): Line24dReceipt {
  const investment = stands
    .map((stand, index) => ({ stand, split: lines.splits?.[index] }))
    .filter(({ stand }) => stand.value.heldFor === "investment");
  const counted = investment.filter(({ stand }) => reforestationOf(stand.value) > 0);
  if (counted.length === 0) return { kind: "none" };
  if (lines.splits === undefined) return { kind: "waits" };
  if (counted.some(({ split }) => (split?.amortized ?? 0) > 0)) {
    return { kind: "gap", reason: AMORTIZATION_GAP };
  }
  const amount = sum(...counted.map(({ split }) => split?.expensed));
  if (amount === 0) return { kind: "none" };
  return { kind: "amount", amount, keys: counted.map(({ stand }) => stand.key) };
}
