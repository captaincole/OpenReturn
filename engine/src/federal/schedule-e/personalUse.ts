/*
 * Schedule E lines 5–19 of a rental real estate property with personal-use days
 * (section 280A). The fact states the property's whole expenses; this file takes
 * the rental part of each, and for a home the part the rents allow.
 *
 * - Some personal use: each expense times the rental share, days rented over all
 *   days of use (irs-1040se-inst-2025::sec::line-2::b03; Pub. 527 Worksheet 5-1
 *   Part I; section 280A(e)). An expense of the rental alone (advertising,
 *   commissions, management fees) is not divided (Worksheet 5-1 line 2d,
 *   irs-pub-527-2025::sec::line-2d::b01).
 * - Used as a home and rented 15 days or more: Worksheet 5-1 Part II limits the
 *   rental expenses to the rents, in its order (section 280A(c)(5);
 *   irs-pub-527-2025::sec::reporting-income-and::b02, ::part-ii-allowable-rental-expenses).
 *   Last year's carryovers join lines 4d and 6c.
 * - A carryover from a year the unit was a home stays limited in a year it is not
 *   (section 280A(c)(5), last sentence; irs-pub-527-2025::sec::dwelling-unit-used-as-a-home::b09).
 */

import type { RentalExpenses, RentalFactValue } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { mustFile4562 } from "../4562/lines.js";
import { dwellingUseOf, rentalShare } from "../rentals/dwellingUse.js";

export type ExpenseKey = Exclude<keyof RentalExpenses, "otherDescription">;

/* Lines 5–19 before section 280A: the stated amounts, line 18 as figured. */
export type ExpenseAmounts = Partial<Record<ExpenseKey, number>>;

/* The return's deduction choice, which Schedule E's columns carry on a home (columns.ts). */
export type DeductionChoice = "itemized" | "standard";
export type WithDeductionChoice = RentalFactValue & { deductionChoice?: DeductionChoice };

export type RentalExpenseResult =
  | {
      kind: "lines";
      lines: ExpenseAmounts;
      /* Last year's carryovers this year allows: operating on line 19, depreciation on line 18. */
      carriedIn: { operating: number; depreciation: number };
    }
  | { kind: "waits" }
  | { kind: "gap"; reason: string };

/*
 * DECISION (2026-12-02, by the author, schedule-e-2): the Schedule E instructions
 * say "You must allocate your expenses based on the number of days of personal
 * use to total use of the property" (irs-1040se-inst-2025::sec::line-2::b03); Pub.
 * 527's Worksheet 5-1 enters "rental expenses that are directly related only to the
 * rental activity ... rental agency fees, advertising" in full on line 2d
 * (irs-pub-527-2025::sec::line-2d::b01), outside the Part I percentage
 * (::keep-for-your-records-2::b01). The engine follows the worksheet: an expense
 * of the rental alone has no personal part to take out.
 */
const DIRECT_KEYS: ReadonlyArray<ExpenseKey> = ["advertising", "commissions", "managementFees"];

/*
 * Worksheet 5-1 lines 4a–4c, in Schedule E line order.
 * DECISION (2026-12-02, by the author, schedule-e-3): "If you can't deduct all of
 * the amount on line 4e or 6d this year, you can allocate the allowable deduction
 * in any way you wish among the expenses included on line 4e or 6d. Enter the
 * amount you allocate to each expense on the appropriate line of Schedule E"
 * (irs-pub-527-2025::sec::line-6e::b01). The engine fills the lines in Schedule E
 * order, last year's carryover last, and puts an allowed carryover on line 19
 * (operating) or line 18 (depreciation): the fact does not say which lines it came from.
 */
const LIMITED_KEYS: ReadonlyArray<ExpenseKey> = [
  "autoAndTravel",
  "cleaningAndMaintenance",
  "insurance",
  "legalAndProfessional",
  "mortgageInterest",
  "otherInterest",
  "repairs",
  "supplies",
  "taxes",
  "utilities",
  "other",
];

/* Lines 2a and 2b for an itemizer, 4b and 4c with the standard deduction. */
const INTEREST_AND_TAX_KEYS: ReadonlyArray<ExpenseKey> = [
  "mortgageInterest",
  "otherInterest",
  "taxes",
];

export const ITEMIZED_HOME_GAP =
  "The return itemizes: Pub. 527 Worksheet 5-1 lines 2a and 2b take the rental part of this home's deductible mortgage interest and real estate taxes before the limit, and Schedule A must leave that part out (irs-pub-527-2025::sec::line-2a::b01, ::line-2b::b01). The engine does not tie Schedule A's mortgage interest or real estate taxes to the home.";

export const FORM_4562_SHARE_GAP =
  "Form 4562 figures the depreciation of this property, which has personal-use days: only the rental part belongs on line 18 (Pub. 527 Worksheet 5-1 line 6b), and the engine does not divide a Form 4562 amount.";

const NONE_CARRIED = { operating: 0, depreciation: 0 };

const carryoversOf = (property: RentalFactValue) => ({
  operating: property.priorYearHomeOperatingCarryover ?? 0,
  depreciation: property.priorYearHomeDepreciationCarryover ?? 0,
});

/* Each expense's rental part; an expense of the rental alone in full. */
function divided(property: RentalFactValue, amounts: ExpenseAmounts): ExpenseAmounts {
  const share = rentalShare(property);
  return Object.fromEntries(
    Object.entries(amounts).map(([key, amount]) => [
      key,
      amount === undefined
        ? undefined
        : roundDollars(DIRECT_KEYS.includes(key as ExpenseKey) ? amount : amount * share),
    ]),
  ) as ExpenseAmounts;
}

/* Each item up to what the budget leaves after the items before it (Worksheet 5-1 lines 4f and 6e). */
function fill(budget: number, items: number[]): number[] {
  return items.map((item, index) =>
    Math.min(item, atLeast(0, budget - sum(...items.slice(0, index)))),
  );
}

const total = (lines: ExpenseAmounts, keys: ReadonlyArray<ExpenseKey>) =>
  sum(...keys.map((key) => lines[key]));

const allLines = (lines: ExpenseAmounts) => sum(...Object.values(lines));

const rentsOf = (property: RentalFactValue) => roundDollars(property.rentsReceived) ?? 0;

/* The home's rental expenses and carryovers are more than its rents, with interest or taxes among them. */
function choiceMatters(property: RentalFactValue, lines: ExpenseAmounts): boolean {
  const carried = carryoversOf(property);
  const expenses = allLines(lines) + carried.operating + carried.depreciation;
  return expenses > rentsOf(property) && total(lines, INTEREST_AND_TAX_KEYS) > 0;
}

/* Worksheet 5-1 Part II with the standard deduction (or no interest and taxes). */
function worksheet(property: RentalFactValue, lines: ExpenseAmounts): RentalExpenseResult {
  const carried = carryoversOf(property);
  const line3 = atLeast(0, rentsOf(property) - total(lines, DIRECT_KEYS));
  const line4 = [...LIMITED_KEYS.map((key) => lines[key] ?? 0), carried.operating];
  const line4f = fill(line3, line4);
  const line5 = atLeast(0, line3 - sum(...line4f));
  const [line18, depreciationCarried] = fill(line5, [
    lines.depreciationOrDepletion ?? 0,
    carried.depreciation,
  ]);
  const allowed = new Map(LIMITED_KEYS.map((key, index) => [key, line4f[index]]));
  const limited = Object.fromEntries(
    Object.entries(lines).map(([key, amount]) => {
      if (amount === undefined || DIRECT_KEYS.includes(key as ExpenseKey)) return [key, amount];
      return [key, key === "depreciationOrDepletion" ? line18 : allowed.get(key as ExpenseKey)];
    }),
  ) as ExpenseAmounts;
  return {
    kind: "lines",
    lines: limited,
    carriedIn: { operating: line4f[LIMITED_KEYS.length], depreciation: depreciationCarried },
  };
}

/* A year the unit is not a home: this year's expenses in full, last year's carryovers up to what the rents leave. */
function carryoversOnly(property: RentalFactValue, lines: ExpenseAmounts): RentalExpenseResult {
  const carried = carryoversOf(property);
  const room = atLeast(0, rentsOf(property) - allLines(lines));
  const [operating, depreciation] = fill(room, [carried.operating, carried.depreciation]);
  return { kind: "lines", lines, carriedIn: { operating, depreciation } };
}

/* With the carryovers placed on lines 18 and 19. */
function withCarryovers(result: RentalExpenseResult): RentalExpenseResult {
  if (result.kind !== "lines") return result;
  const { lines, carriedIn } = result;
  const place = (amount: number | undefined, carried: number) =>
    carried > 0 ? sum(amount, carried) : amount;
  return {
    ...result,
    lines: {
      ...lines,
      depreciationOrDepletion: place(lines.depreciationOrDepletion, carriedIn.depreciation),
      other: place(lines.other, carriedIn.operating),
    },
  };
}

/* Why the property's lines 5–21 are a case the engine does not handle. */
function shareGap(property: RentalFactValue): string | undefined {
  const depreciation = property.depreciation;
  return rentalShare(property) < 1 && depreciation && mustFile4562(depreciation)
    ? FORM_4562_SHARE_GAP
    : undefined;
}

/*
 * Lines 5–19 after section 280A. Waits while line 2's days are unstated, and,
 * where a limit applies, while line 18 or the deduction choice is unknown.
 */
export function rentalExpenses(
  property: RentalFactValue,
  amounts: ExpenseAmounts,
  line18Known: boolean,
): RentalExpenseResult {
  const use = dwellingUseOf(property);
  if (use === undefined) return { kind: "waits" };
  if (use === "excluded") return { kind: "lines", lines: {}, carriedIn: NONE_CARRIED };
  const gap = shareGap(property);
  if (gap) return { kind: "gap", reason: gap };
  const lines = divided(property, amounts);
  const carried = carryoversOf(property);
  const limit = use === "home" || carried.operating + carried.depreciation > 0;
  if (!limit) return { kind: "lines", lines, carriedIn: NONE_CARRIED };
  if (!line18Known) return { kind: "waits" };
  if (use !== "home") return withCarryovers(carryoversOnly(property, lines));
  if (choiceMatters(property, lines)) {
    const choice = (property as WithDeductionChoice).deductionChoice;
    if (choice === undefined) return { kind: "waits" };
    if (choice === "itemized") return { kind: "gap", reason: ITEMIZED_HOME_GAP };
  }
  return withCarryovers(worksheet(property, lines));
}

/* The home's limit waits on the return's deduction choice (decisions.itemize_vs_standard). */
export function needsDeductionChoice(
  property: RentalFactValue,
  amounts: ExpenseAmounts,
  line18Known: boolean,
): boolean {
  if (dwellingUseOf(property) !== "home" || !line18Known || shareGap(property)) return false;
  return choiceMatters(property, divided(property, amounts));
}

/* A home's carryovers from last year are unstated (Worksheet 5-1 lines 4d and 6c). */
export function homeCarryoversOpen(property: RentalFactValue): boolean {
  return (
    dwellingUseOf(property) === "home" &&
    (property.priorYearHomeOperatingCarryover === undefined ||
      property.priorYearHomeDepreciationCarryover === undefined)
  );
}
