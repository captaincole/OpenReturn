/*
 * The amounts Form 3115 figures: Schedule A line 2h, the section 481(a)
 * adjustment on line 26, the adjustment period, and the part of the
 * adjustment that belongs to 2025, the year of change. Pure arithmetic.
 */

import type {
  AccountingMethodChangeFactValue,
  AuditProtectionCategory,
  InventoryChange,
  OverallMethodChange,
} from "../../facts/kinds/accountingMethodChange.js";
import { roundDollars, sum } from "../../money.js";

/* The year of change of every change the engine files: the tax year of this return (year-of-change::b01). */
export const YEAR_OF_CHANGE = 2025;

/*
 * irs-3115-inst-2025::sec::line-25::b01: "The section 481(a) adjustment
 * period is generally 1 tax year (year of change) for a negative section
 * 481(a) adjustment and 4 tax years (year of change and next 3 tax years) for
 * a positive section 481(a) adjustment. However, when an applicant is under
 * examination, the section 481(a) adjustment period is 2 tax years ... unless
 * one of the following categories described on line 7b applies: 3-month
 * window, 120-day window period, method not before the director, or CAP."
 */
export const NEGATIVE_ADJUSTMENT_YEARS = 1;
export const POSITIVE_ADJUSTMENT_YEARS = 4;
export const UNDER_EXAMINATION_POSITIVE_YEARS = 2;

/*
 * irs-3115-inst-2025::sec::line-28::b01: "An applicant may elect a 1-year
 * section 481(a) adjustment period for a positive section 481(a) adjustment
 * that is less than $50,000."
 */
export const DE_MINIMIS_LIMIT = 50_000;

/* The line 7b categories that keep the 4-year period for an applicant under examination (CAP is for consolidated groups only). */
const KEEPS_FOUR_YEARS: ReadonlyArray<AuditProtectionCategory> = [
  "three_month_window",
  "120_day_window",
  "method_not_before_director",
];

/* Schedule A, Part I, lines 2a to 2h, whole dollars. */
export interface ScheduleALines {
  line2a: number;
  line2b: number;
  line2c: number;
  line2d: number;
  line2e: number;
  line2f: number;
  line2g: number;
  line2h: number;
}

/*
 * Lines 2a to 2g: each amount as of the close of 2024, with its effect on
 * income; "If none, state 'None'" (irs-3115-face-2025::sec::face-part-i-2::b01),
 * so an absent line is 0, printed "None". Line 2h: "Combine lines 2a–2g"
 * (face-part-i-2::b02), the rounded lines (line-2h::b01: accrued income
 * $250,000 less the $50,000 uncollectible, accrued expenses ($75,000) on line
 * 2c and the recurring item ($5,000) on line 2g give +$120,000).
 */
export function scheduleALines(change: OverallMethodChange): ScheduleALines {
  const lines = {
    line2a: roundDollars(change.incomeAccruedNotReceived ?? 0),
    line2b: roundDollars(change.incomeReceivedBeforeEarned ?? 0),
    line2c: roundDollars(change.expensesAccruedNotPaid ?? 0),
    line2d: roundDollars(change.prepaidExpensesDeducted ?? 0),
    line2e: roundDollars(change.suppliesOnHand ?? 0),
    line2f: roundDollars(change.inventoryOnHand ?? 0),
    line2g: roundDollars(change.other?.amount ?? 0),
  };
  return { ...lines, line2h: sum(...Object.values(lines)) };
}

/*
 * A change of inventory valuation: the beginning inventory of 2025 under the
 * proposed method less the one under the present method
 * (irs-3115-inst-2025::sec::line-25::b06, Example 1: $120,000 − $100,000 =
 * +$20,000). Schedule D line 4b holds both values.
 */
export function inventoryAdjustment(inventories: InventoryChange): number {
  return (
    roundDollars(inventories.endingValueProposed) - roundDollars(inventories.endingValuePresent)
  );
}

/*
 * "If the applicant is currently using a LIFO inventory method or submethod
 * and is changing to another LIFO inventory method or submethod, Schedule D,
 * Part II, is not applicable. Use Schedule C, Changes Within the LIFO
 * Inventory Method" (irs-3115-inst-2025::sec::part-ii-change-in-valuing-inventories-including::b01).
 */
export function changesWithinLifo(inventories: InventoryChange | undefined): boolean {
  return (
    inventories?.present.identification === "lifo" &&
    inventories.proposed.identification === "lifo"
  );
}

/* The Schedule D, Part II change of inventory valuation; undefined for none, or for a change within LIFO. */
export function partTwoInventories(
  change: AccountingMethodChangeFactValue,
): InventoryChange | undefined {
  return changesWithinLifo(change.inventories) ? undefined : change.inventories;
}

export type Line26 =
  { kind: "cut_off" } | { kind: "amount"; amount: number } | { kind: "open"; reason: string };

/*
 * Line 26. A change on a cut-off basis has none: "do not complete lines 26,
 * 27, 28, and 29" (irs-3115-face-2025::sec::face-part-iv::b01). With Schedule
 * A, line 26 is line 2h ("Also enter the net amount ... on Part IV, line 26",
 * face-part-i-2::b02). Otherwise the statement's components, cents kept and
 * the total rounded ("If it is based on more than one component, show the
 * computation for each component", face-part-iv::b01; line-25::b08, Example
 * 2: +$40,000 and ($8,000) give +$32,000); with no statement, a Schedule D
 * Part II change's line 4b values (inventoryAdjustment).
 */
export function line26(change: AccountingMethodChangeFactValue): Line26 {
  if (change.cutOffBasis) return { kind: "cut_off" };
  const { overallMethod, adjustmentComponents } = change;
  const inventories = partTwoInventories(change);
  if (overallMethod && adjustmentComponents)
    return { kind: "open", reason: "both Schedule A and a statement of components state line 26" };
  if (overallMethod) return { kind: "amount", amount: scheduleALines(overallMethod).line2h };
  if (adjustmentComponents)
    return {
      kind: "amount",
      amount: roundDollars(sum(...adjustmentComponents.map((component) => component.amount))),
    };
  if (inventories) return { kind: "amount", amount: inventoryAdjustment(inventories) };
  return { kind: "open", reason: "the section 481(a) adjustment is not stated" };
}

/* The two windows that need an item that "is not an issue under consideration" (line 6b). */
const WINDOWS: ReadonlyArray<AuditProtectionCategory> = ["three_month_window", "120_day_window"];

/*
 * A line 7b category an applicant under examination falls into. Line 7b is
 * asked only after a Yes on line 7a ("If 'Yes,' check the applicable box",
 * irs-3115-face-2025::sec::face-part-ii-2::b01), so a No leaves none. The
 * 3-month and the 120-day window apply only when "the accounting method for
 * the same item the applicant is requesting to change is not an issue under
 * consideration" (irs-3115-inst-2025::sec::line-7b::b02), line 6b.
 */
export function examCategoryApplies(
  change: AccountingMethodChangeFactValue,
  category: AuditProtectionCategory,
): boolean {
  if (!change.underExamination || change.auditProtection === "no") return false;
  if (!(change.auditProtectionCategories ?? []).includes(category)) return false;
  return !(WINDOWS.includes(category) && change.issueUnderConsideration === true);
}

/* An applicant under examination keeps the 4-year period only with one of the line 7b categories that line-25::b01 names. */
export function keepsFourYearPeriod(change: AccountingMethodChangeFactValue): boolean {
  if (!change.underExamination) return true;
  return KEEPS_FOUR_YEARS.some((category) => examCategoryApplies(change, category));
}

export type AdjustmentPeriod = { kind: "years"; years: number } | { kind: "open"; reason: string };

/*
 * The section 481(a) adjustment period (line-25::b01), or the 1-year period
 * of a line 28 election (line-28::b01). A $50,000 de minimis election of an
 * adjustment that is not less than $50,000 is not allowed, so the period is
 * not known.
 */
export function adjustmentPeriod(
  change: AccountingMethodChangeFactValue,
  adjustment: number,
): AdjustmentPeriod {
  if (adjustment <= 0) return { kind: "years", years: NEGATIVE_ADJUSTMENT_YEARS };
  const election = change.fullAdjustmentElection;
  if (election === "de_minimis")
    return adjustment < DE_MINIMIS_LIMIT
      ? { kind: "years", years: 1 }
      : {
          kind: "open",
          reason: "the $50,000 de minimis election needs an adjustment under $50,000",
        };
  if (election === "eligible_acquisition") return { kind: "years", years: 1 };
  return {
    kind: "years",
    years: keepsFourYearPeriod(change)
      ? POSITIVE_ADJUSTMENT_YEARS
      : UNDER_EXAMINATION_POSITIVE_YEARS,
  };
}

/*
 * The part of the adjustment for 2025, the first year of its period, in
 * whole dollars: the whole adjustment over 1 year, a ratable part over 2 or
 * 4 years (QUESTIONS.md question 3).
 */
export function firstYearPart(adjustment: number, years: number): number {
  return roundDollars(adjustment / years);
}

export type YearOfChangeAmounts =
  | { kind: "amounts"; adjustment: number; priorRemaining: number }
  | { kind: "open"; reason: string };

/*
 * What the change puts in 2025's income: the first-year part of line 26, and
 * line 27, the remaining portion of a prior change's adjustment that the
 * applicant must "take ... into account in the year of change"
 * (irs-3115-inst-2025::sec::line-27::b01). A cut-off change puts in nothing.
 */
export function yearOfChangeAmounts(change: AccountingMethodChangeFactValue): YearOfChangeAmounts {
  const line = line26(change);
  if (line.kind === "cut_off") return { kind: "amounts", adjustment: 0, priorRemaining: 0 };
  if (line.kind === "open") return line;
  const period = adjustmentPeriod(change, line.amount);
  if (period.kind === "open") return period;
  return {
    kind: "amounts",
    adjustment: firstYearPart(line.amount, period.years),
    priorRemaining: roundDollars(change.priorAdjustmentRemaining ?? 0),
  };
}
