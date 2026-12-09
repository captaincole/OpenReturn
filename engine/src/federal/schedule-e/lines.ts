/*
 * Part I lines 3–21, one set per column. Hand-written (MANUAL EDIT): the
 * bindings spread partIColumnBindings for columns A–C.
 */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import type { RentalFactValue, ScopedDepreciation } from "../../facts/index.js";
import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { methodChangeGapOf } from "../3115/receivers.js";
import { activityDepreciation, line44 } from "../4562/lines.js";
import { dwellingUseOf } from "../rentals/dwellingUse.js";
import { vehicleExpenses } from "../schedule-f/expenses.js";
import { propertiesOnCopy, propertyInCopy } from "./columns.js";
import type { PropertyColumn, RentalProperty, ScheduleEFilingInfo } from "./filingInfo.js";
import {
  needsDeductionChoice,
  rentalExpenses,
  type ExpenseAmounts,
  type ExpenseKey,
} from "./personalUse.js";
import type { ScheduleE } from "./types.js";

type Fn = (f: FormAccessor<ScheduleE>, info: ScheduleEFilingInfo) => unknown;
export type PartIBindings = Partial<{
  [K in keyof ScheduleE]: BindingFn<ScheduleE, ScheduleEFilingInfo, K>;
}>;

/* Lines 5–19: the fieldId's line part, and the fact's amount. */
const EXPENSE_LINES: ReadonlyArray<readonly [string, ExpenseKey]> = [
  ["5_advertising", "advertising"],
  ["6_auto_and_travel", "autoAndTravel"],
  ["7_cleaning_and_maintenance", "cleaningAndMaintenance"],
  ["8_commissions", "commissions"],
  ["9_insurance", "insurance"],
  ["10_legal_professional_fees", "legalAndProfessional"],
  ["11_management_fees", "managementFees"],
  ["12_mortgage_interest", "mortgageInterest"],
  ["13_other_interest", "otherInterest"],
  ["14_repairs", "repairs"],
  ["15_supplies", "supplies"],
  ["16_taxes", "taxes"],
  ["17_utilities", "utilities"],
  ["18_depreciation_or_depletion", "depreciationOrDepletion"],
  ["19_other", "other"],
];

const isRealEstate = (property: RentalFactValue) => property.propertyType !== "royalties";

/* Real estate whose line 2 personal-use days the fact does not state. */
export function personalUseUnknown(property: RentalFactValue): boolean {
  return isRealEstate(property) && property.personalUseDays === undefined;
}

/* Line 3 waits on line 2's days: a home rented under 15 days is not reported (rentals/dwellingUse.ts). */
function rentsReported(property: RentalFactValue): boolean {
  const use = dwellingUseOf(property);
  return use !== undefined && use !== "excluded";
}

export const rents = (property: RentalFactValue) =>
  rentsReported(property) ? roundDollars(property.rentsReceived) : undefined;

export const royalties = (property: RentalFactValue) => roundDollars(property.royaltiesReceived);

/*
 * Line 18 (irs-1040se-inst-2025::sec::line-18): the property's stated amount
 * and its Form 4562 answers (the depreciation of property placed in service in
 * 2025 needs the form).
 */
const line18 = (property: RentalFactValue) =>
  activityDepreciation(property.expenses?.depreciationOrDepletion, property.depreciation);

const RENTAL_AMORTIZATION_GAP =
  "Amortization (Form 4562 line 44) of a rental goes on line 19 with the other expenses; the engine does not add it there.";

/*
 * Line 18 when the engine figures it: undefined while it waits, or when it or
 * the rental's amortization is a gap (rentalDepreciationGap says why).
 */
function knownLine18(property: RentalFactValue): { amount: number | undefined } | undefined {
  // MANUAL EDIT: a Form 3115 change that waits for an answer holds lines 18 to 21 (federal/3115/placement.ts).
  if (property.methodChangeHold?.kind === "waits") return undefined;
  const result = line18(property);
  if (result.kind !== "amount" || (line44(property.depreciation) ?? 0) > 0) return undefined;
  return { amount: result.amount };
}

/*
 * Line 6: the stated auto and travel expenses, plus each standard-mileage
 * vehicle's miles at 70 cents and every vehicle's parking and tolls
 * (irs-1040se-inst-2025::sec::line-6::b01), as Schedule F line 10 adds them.
 */
const line6 = (property: RentalFactValue) =>
  vehicleExpenses(property.vehicles, property.expenses?.autoAndTravel);

/* Lines 5–19 as stated, line 6 and line 18 as figured, before section 280A (personalUse.ts). */
function statedAmounts(property: RentalFactValue): ExpenseAmounts {
  const line18Amount = knownLine18(property)?.amount;
  const figured = (key: ExpenseKey) =>
    key === "depreciationOrDepletion"
      ? line18Amount
      : key === "autoAndTravel"
        ? line6(property)
        : property.expenses?.[key];
  return Object.fromEntries(EXPENSE_LINES.map(([, key]) => [key, figured(key)])) as ExpenseAmounts;
}

/* Lines 5–19 after the rental share and a home's limit (personalUse.ts). */
export const expenseResult = (property: RentalFactValue) =>
  rentalExpenses(property, statedAmounts(property), knownLine18(property) !== undefined);

/* The home's lines wait on decisions.itemize_vs_standard (personalUse.ts). */
export const deductionChoiceNeeded = (property: RentalFactValue) =>
  needsDeductionChoice(property, statedAmounts(property), knownLine18(property) !== undefined);

export const expense = (property: RentalFactValue, key: ExpenseKey) => {
  const result = expenseResult(property);
  return result.kind === "lines" ? result.lines[key] : undefined;
};

/* Why lines 5–21 are a case the engine does not handle: a Form 4562 share, or an itemizer's home. */
export function personalUseGap(property: RentalFactValue): string | undefined {
  const result = expenseResult(property);
  return result.kind === "gap" ? result.reason : undefined;
}

/* Why the property's line 18 (and the lines after it) is a case the engine does not handle. */
export function rentalDepreciationGap(property: RentalFactValue): string | undefined {
  const result = line18(property);
  if (result.kind === "gap") return result.reason;
  return (line44(property.depreciation) ?? 0) > 0 ? RENTAL_AMORTIZATION_GAP : undefined;
}

/* MANUAL EDIT: a Form 7205 deduction the engine cannot place on line 19 (federal/7205/figures.ts). */
const buildingDeductionGap = (property: RentalFactValue) =>
  (property.depreciation as ScopedDepreciation | undefined)?.section179dGap;

// Line 20 adds the rounded lines 5–19; it waits while line 18 waits for Form 4562.
export function totalExpenses(property: RentalFactValue) {
  const result = expenseResult(property);
  if (result.kind !== "lines" || knownLine18(property) === undefined) return undefined;
  if (interestHeld(property)) return undefined;
  return sumOrBlank(...EXPENSE_LINES.map(([, key]) => result.lines[key]));
}

/*
 * Form 8990's hold on lines 12 and 13 of a rental business under the business
 * interest limit, or one that may be (rentals/interestLimit.ts): its gap, and
 * whether the lines wait on the Form 8990 answers.
 */
export const interestLimitGap = (property: RentalFactValue) =>
  property.interestLimitHold?.kind === "gap" ? property.interestLimitHold.reason : undefined;
const interestHeld = (property: RentalFactValue) => property.interestLimitHold !== undefined;
const INTEREST_KEYS: ReadonlyArray<ExpenseKey> = ["mortgageInterest", "otherInterest"];

/* Line 3 and 4 less line 20, before the at-risk rules; undefined when blank or blocked. */
export function netIncomeOrLoss(property: RentalFactValue): number | undefined {
  if (!rentsReported(property) || expenseResult(property).kind !== "lines") return undefined;
  if (interestHeld(property)) return undefined;
  if (knownLine18(property) === undefined) return undefined;
  const income = sumOrBlank(rents(property), roundDollars(property.royaltiesReceived));
  const expenses = totalExpenses(property);
  if (income === undefined && expenses === undefined) return undefined;
  return sum(income) - sum(expenses);
}

/*
 * irs-1040se-inst-2025::sec::line-21::b01: with amounts not at risk, Form 6198
 * figures the loss, so a loss waits on allInvestmentAtRisk (and is a gap when
 * some is not at risk, rentalAtRiskGap).
 */
function incomeOrLoss(property: RentalFactValue): number | undefined {
  const net = netIncomeOrLoss(property);
  if (net === undefined || net >= 0) return net;
  return property.allInvestmentAtRisk === true ? net : undefined;
}

/*
 * A rental loss with some investment not at risk: "use Form 6198 to determine
 * the amount of your deductible loss. Enter that amount in the appropriate
 * column of Schedule E, line 21" (irs-1040se-inst-2025::sec::line-21::b01,
 * ::b02). The rental fact holds no amounts at risk and no carried at-risk loss,
 * and Form 8582 would then take the loss Form 6198 allows, so the rental is
 * not connected to Form 6198: its line 21 is a gap, never the whole loss.
 */
export function rentalAtRiskGap(property: RentalFactValue): string | undefined {
  if (property.allInvestmentAtRisk !== false) return undefined;
  const net = netIncomeOrLoss(property);
  return net !== undefined && net < 0
    ? "Some of the investment in this rental is not at risk, so Form 6198 limits its loss (irs-1040se-inst-2025::sec::line-21::b01); Form 6198 for a rental is not modeled."
    : undefined;
}

/* Why the property's line 21 is a case the engine does not handle: Form 4562, section 280A, Form 8990 or Form 6198. */
export const rentalLine21Gap = (property: RentalFactValue) =>
  rentalDepreciationGap(property) ??
  personalUseGap(property) ??
  interestLimitGap(property) ??
  rentalAtRiskGap(property);

/*
 * Line 21 as its binding computes it, from the fact alone: undefined while it
 * waits or is a gap. The K-1 passive limit reads it for Form 8582's rows.
 */
export function line21Amount(property: RentalFactValue): number | undefined {
  return rentalLine21Gap(property) ? undefined : incomeOrLoss(property);
}

/*
 * Line 21 for any property across copies: copy 0 reads the evaluated Schedule E
 * field (preserving any mock or copy-0 evaluation), and later copies figure
 * line 21 directly from the fact.
 */
export function line21OfProperty(
  read: (fieldId: string) => unknown,
  property: RentalProperty,
): number | undefined {
  return (property.copyIndex ?? 0) === 0
    ? numberOrBlank(read(`schedule-e.0.line.21_income_or_loss_${property.column}`))
    : line21Amount(property.value);
}

/* Line 19's list entry for last year's carryover that a home's limit allows (personalUse.ts). */
export const CARRYOVER_DESCRIPTION = "Section 280A carryover (Pub. 527 Worksheet 5-1)";

/* What line 19 holds for a property: its other expenses, and an allowed carryover. */
function line19Parts(property: RentalFactValue): Array<string | undefined> {
  const stated = (property.expenses?.other ?? 0) > 0 ? [property.expenses?.otherDescription] : [];
  const result = expenseResult(property);
  const carried =
    result.kind === "lines" && result.carriedIn.operating > 0 ? [CARRYOVER_DESCRIPTION] : [];
  return [...stated, ...carried];
}

// One "Other (list)" box serves all three columns of this copy; several are labeled by column.
export function otherExpenseDescription(info: ScheduleEFilingInfo) {
  const others = propertiesOnCopy(info)
    .map((property) => ({ column: property.column, parts: line19Parts(property.value) }))
    .filter((entry) => entry.parts.length > 0);
  if (others.length === 0) return undefined;
  if (others.some((entry) => entry.parts.some((part) => !part))) return undefined;
  const text = (entry: (typeof others)[number]) => entry.parts.join(", ");
  if (others.length === 1) return text(others[0]);
  return others.map((entry) => `${entry.column.toUpperCase()}: ${text(entry)}`).join("; ");
}

/* Lines 3–21 for one column; an empty column stays blank. */
export function partIColumnBindings(column: PropertyColumn): PartIBindings {
  const amount =
    (line: (property: RentalFactValue) => number | undefined): Fn =>
    (_, info) => {
      const property = propertyInCopy(info, column)?.value;
      return property ? line(property) : undefined;
    };
  // MANUAL EDIT: a Form 4562 case the engine does not handle makes lines 18, 20 and 21 unsupported; a Form 6198 case, line 21.
  const withGap =
    (gapOf: (property: RentalFactValue) => string | undefined) =>
    (line: (property: RentalFactValue) => number | undefined): Fn =>
    (form, info) => {
      const property = propertyInCopy(info, column)?.value;
      const gap = property ? gapOf(property) : undefined;
      return gap ? unsupported(gap) : amount(line)(form, info);
    };
  const afterDepreciation = withGap(
    (property) =>
      rentalDepreciationGap(property) ?? personalUseGap(property) ?? interestLimitGap(property),
  );
  const expenseLine = withGap(personalUseGap);
  // MANUAL EDIT: Form 8990's limit holds lines 12 and 13 (rentals/interestLimit.ts).
  const interestLine = withGap(
    (property) => personalUseGap(property) ?? interestLimitGap(property),
  );
  const out: Record<string, Fn> = {
    [`0.line.3_rents_received_${column}`]: amount(rents),
    [`0.line.4_royalties_received_${column}`]: amount((property) =>
      roundDollars(property.royaltiesReceived),
    ),
    [`0.line.20_total_expenses_${column}`]: afterDepreciation(totalExpenses),
    [`0.line.21_income_or_loss_${column}`]: withGap(rentalLine21Gap)(incomeOrLoss),
  };
  for (const [line, key] of EXPENSE_LINES) {
    const read = (property: RentalFactValue) => expense(property, key);
    // MANUAL EDIT: line 19 holds the Form 7205 deduction; a gap placing it stops the line too.
    out[`0.line.${line}_${column}`] =
      key === "depreciationOrDepletion"
        ? afterDepreciation(read)
        : key === "other"
          ? // MANUAL EDIT: a Form 3115 change holds line 19 (federal/3115/receivers.ts).
            withGap(
              (property) =>
                methodChangeGapOf(property.methodChangeHold) ??
                buildingDeductionGap(property) ??
                personalUseGap(property),
            )((property) => (property.methodChangeHold ? undefined : read(property)))
          : INTEREST_KEYS.includes(key)
            ? interestLine((property) => (interestHeld(property) ? undefined : read(property)))
            : expenseLine(read);
  }
  return out as PartIBindings;
}
