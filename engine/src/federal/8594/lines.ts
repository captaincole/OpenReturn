/*
 * Form 8594 arithmetic: the residual method for the original statement (Part
 * II) and the reallocation of an increase or decrease (Part III). Pure: it
 * reads amounts, never facts. Each class amount keeps its cents; each printed
 * line rounds, and a total rounds once.
 */

import {
  ASSET_CLASSES,
  type AssetClass,
  type AssetClassAmounts,
} from "../../facts/kinds/assetAcquisition.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/* The classes the residual method fills up to their fair market value, in order, after Class I (when-to-file::b08 step 2). */
const CAPPED_CLASSES: readonly AssetClass[] = ["II", "III", "IV", "V", "VI"];
/* A decrease comes off Class VII, then VI, V, IV, III and II (when-to-file::b10); never Class I. */
const DECREASE_ORDER: readonly AssetClass[] = ["VII", "VI", "V", "IV", "III", "II"];

/* The form's six rows: Classes VI and VII share one (irs-8594-inst-2025::sec::line-4::b01). */
export const FORM_ROWS = ["I", "II", "III", "IV", "V", "VI_VII"] as const;
export type FormRow = (typeof FORM_ROWS)[number];

/* Line 9: characters on one of its rows, and its rows; more goes on an attached sheet (the form's line 9). */
export const REASON_ROW_CHARACTERS = 90;
export const REASON_ROWS = 18;

export const CONSIDERATION_BELOW_CLASS_I =
  "The consideration on line 3 is less than the Class I assets: the residual method first reduces the consideration by them (irs-8594-inst-2025::sec::when-to-file::b08), and the instructions give no rule for a remainder below 0.";
export const DECREASE_BELOW_ZERO =
  "The decrease is more than the amounts allocated to Classes II to VII: no class goes below zero, and Class I is never reduced (irs-8594-inst-2025::sec::when-to-file::b10).";

const amountOf = (amounts: AssetClassAmounts, assetClass: AssetClass): number =>
  amounts[assetClass] ?? 0;

/*
 * DECISION (2026-11-28, by the author, 8594-1): line 4's allocation column is the
 * residual method's result from line 3 and the stated class values, not an
 * allocation stated on its own. Text A, the instructions: "Use the residual
 * method under sections 1.338-6 and 1.338-7 ... for the allocation of the
 * consideration", and "The amount allocated to an asset, other than a Class
 * VII asset, cannot exceed its fair market value on the purchase date"
 * (irs-8594-inst-2025::sec::when-to-file::b07, ::b08). Text B, Pub 544: "The
 * buyer and seller may enter into a written agreement as to the allocation of
 * any consideration or the FMV of any of the assets. This agreement is binding
 * on both parties" (irs-pub-544-2025::sec::sale-of-a-business::b07). The
 * engine follows text A, the form's own instructions: an agreement is recorded
 * as the class values it states, so one input gives line 4 and the purchaser's
 * Form 4562 basis, never two numbers. Section 1060(a) supports both texts
 * (usc-26-2025::sec::s1060::a). docs/rule-decisions.md row 8594-1.
 *
 * The residual method (irs-8594-inst-2025::sec::when-to-file::b07, ::b08):
 * Class I takes its actual amount; Classes II to VI each take the remaining
 * consideration up to their fair market value, in order; Class VII takes the
 * rest. Undefined when the consideration does not cover Class I.
 */
export function residualAllocation(
  consideration: number,
  fairMarketValues: AssetClassAmounts,
): Record<AssetClass, number> | undefined {
  const classI = amountOf(fairMarketValues, "I");
  if (consideration < classI) return undefined;
  const allocation = { I: classI } as Record<AssetClass, number>;
  let remaining = consideration - classI;
  for (const assetClass of CAPPED_CLASSES) {
    const taken = Math.min(amountOf(fairMarketValues, assetClass), remaining);
    allocation[assetClass] = taken;
    remaining -= taken;
  }
  allocation.VII = remaining;
  return allocation;
}

/*
 * An increase (when-to-file::b09): Class I first, then each class in order,
 * each up to its fair market value on the purchase date less what it already
 * holds; the rest to Class VII. A decrease (::b10): off Class VII, then VI, V,
 * IV, III and II, none below zero. The change of each class, cents kept;
 * undefined when a decrease does not fit.
 */
export function reallocation(
  change: number,
  previouslyReported: AssetClassAmounts,
  fairMarketValues: AssetClassAmounts,
): Record<AssetClass, number> | undefined {
  const changes = Object.fromEntries(ASSET_CLASSES.map((each) => [each, 0])) as Record<
    AssetClass,
    number
  >;
  if (change >= 0) {
    let remaining = change;
    for (const assetClass of ["I", ...CAPPED_CLASSES] as AssetClass[]) {
      const room = atLeast(
        0,
        amountOf(fairMarketValues, assetClass) - amountOf(previouslyReported, assetClass),
      );
      changes[assetClass] = Math.min(room, remaining);
      remaining -= changes[assetClass];
    }
    changes.VII = remaining;
    return changes;
  }
  let remaining = -change;
  for (const assetClass of DECREASE_ORDER) {
    const cut = Math.min(amountOf(previouslyReported, assetClass), remaining);
    // 0 − cut, not −cut: a class with nothing taken holds 0, not −0.
    changes[assetClass] = 0 - cut;
    remaining -= cut;
  }
  return remaining > 0 ? undefined : changes;
}

/* The amount of one row of the form: Classes VI and VII add. */
export function rowAmount(amounts: AssetClassAmounts, row: FormRow): number {
  return row === "VI_VII" ? sum(amounts.VI, amounts.VII) : amountOf(amounts, row);
}

export interface OriginalStatementLines {
  line3: number;
  /* Line 4, the fair market value column, per row, rounded. */
  fairMarketValue: Record<FormRow, number>;
  /* Line 4, the allocation column, per row, rounded. */
  allocation: Record<FormRow, number>;
  totalFairMarketValue: number;
  totalAllocation: number;
  /* The allocation of each class, cents kept, for the forms that read it. */
  classAllocation: Record<AssetClass, number>;
}

const byRow = (read: (row: FormRow) => number) =>
  Object.fromEntries(FORM_ROWS.map((row) => [row, roundDollars(read(row))])) as Record<
    FormRow,
    number
  >;

/*
 * Part II (irs-8594-inst-2025::sec::line-4::b01): each class's total fair
 * market value and its allocation. Class VII's value is the stated one, else
 * its residual amount (QUESTIONS.md item 2). The totals keep each row's cents
 * and round once.
 */
export function originalStatementLines(
  consideration: number,
  fairMarketValues: AssetClassAmounts,
): OriginalStatementLines | undefined {
  const allocation = residualAllocation(consideration, fairMarketValues);
  if (allocation === undefined) return undefined;
  const values: AssetClassAmounts = {
    ...fairMarketValues,
    VII: fairMarketValues.VII ?? allocation.VII,
  };
  return {
    line3: roundDollars(consideration),
    fairMarketValue: byRow((row) => rowAmount(values, row)),
    allocation: byRow((row) => rowAmount(allocation, row)),
    totalFairMarketValue: roundDollars(sum(...ASSET_CLASSES.map((each) => values[each]))),
    totalAllocation: roundDollars(sum(...ASSET_CLASSES.map((each) => allocation[each]))),
    classAllocation: allocation,
  };
}

export interface SupplementalStatementLines {
  /* Line 3: the consideration as redetermined (QUESTIONS.md item 4). */
  line3: number;
  previouslyReported: Record<FormRow, number>;
  change: Record<FormRow, number>;
  redetermined: Record<FormRow, number>;
  totalPreviouslyReported: number;
  totalRedetermined: number;
  /* The change of each class, cents kept. */
  classChange: Record<AssetClass, number>;
}

/*
 * Part III line 8: the allocation as previously reported, its increase or
 * (decrease) by the reallocation rules, and the redetermined allocation, the
 * first column plus the second.
 */
export function supplementalStatementLines(
  change: number,
  previouslyReported: AssetClassAmounts,
  fairMarketValues: AssetClassAmounts,
): SupplementalStatementLines | undefined {
  const changes = reallocation(change, previouslyReported, fairMarketValues);
  if (changes === undefined) return undefined;
  const redetermined = Object.fromEntries(
    ASSET_CLASSES.map((each) => [each, amountOf(previouslyReported, each) + changes[each]]),
  ) as Record<AssetClass, number>;
  const total = (amounts: AssetClassAmounts) =>
    roundDollars(sum(...ASSET_CLASSES.map((each) => amounts[each])));
  return {
    line3: total(redetermined),
    previouslyReported: byRow((row) => rowAmount(previouslyReported, row)),
    change: byRow((row) => rowAmount(changes, row)),
    redetermined: byRow((row) => rowAmount(redetermined, row)),
    totalPreviouslyReported: total(previouslyReported),
    totalRedetermined: total(redetermined),
    classChange: changes,
  };
}

/*
 * Line 9's rows: the stated reason, split between words into rows of at most
 * REASON_ROW_CHARACTERS. A word longer than a row has a row of its own.
 */
export function reasonRows(reasons: string): string[] {
  const words = reasons.split(" ").filter((word) => word !== "");
  return words.reduce<string[]>((rows, word) => {
    const last = rows[rows.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= REASON_ROW_CHARACTERS) {
      return [...rows.slice(0, -1), `${last} ${word}`];
    }
    return [...rows, word];
  }, []);
}
