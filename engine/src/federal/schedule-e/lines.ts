/*
 * Part I lines 3–21, one set per column. Hand-written (MANUAL EDIT): the
 * bindings spread partIColumnBindings for columns A–C.
 */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import type { RentalExpenses, RentalFactValue, ScopedDepreciation } from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { activityDepreciation, line44 } from "../4562/lines.js";
import type { PropertyColumn, ScheduleEFilingInfo } from "./filingInfo.js";
import type { ScheduleE } from "./types.js";

type Fn = (f: FormAccessor<ScheduleE>, info: ScheduleEFilingInfo) => unknown;
export type PartIBindings = Partial<{
  [K in keyof ScheduleE]: BindingFn<ScheduleE, ScheduleEFilingInfo, K>;
}>;

/* irs-1040se-inst-2025::sec::line-2::b02: used as a home above the greater of 14 days or 10% of fair rental days. */
const HOME_PERSONAL_USE_DAYS = 14;
const HOME_PERSONAL_USE_SHARE = 0.1;
/* A home rented fewer than 15 days reports no rent and no expenses (line-2::b02). */
const MIN_HOME_RENTAL_DAYS = 15;

type ExpenseKey = Exclude<keyof RentalExpenses, "otherDescription">;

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

function usedAsHome(property: RentalFactValue): boolean | undefined {
  const { personalUseDays, fairRentalDays } = property;
  if (personalUseDays === 0) return false;
  if (personalUseDays === undefined || fairRentalDays === undefined) return undefined;
  return (
    personalUseDays > Math.max(HOME_PERSONAL_USE_DAYS, HOME_PERSONAL_USE_SHARE * fairRentalDays)
  );
}

/* Line 3 waits on line 2's days: a home rented under 15 days is not reported. */
function rentsReported(property: RentalFactValue): boolean {
  if (!isRealEstate(property)) return true;
  const home = usedAsHome(property);
  if (home === undefined) return false;
  return !home || (property.fairRentalDays ?? 0) >= MIN_HOME_RENTAL_DAYS;
}

/*
 * Personal-use days need the expenses split by days (line-2::b03) and, for a home,
 * Pub. 527's limits; the fact does not say whether the stated amounts are split.
 */
function expensesAsStated(property: RentalFactValue): boolean {
  return !isRealEstate(property) || property.personalUseDays === 0;
}

/* Real estate whose line 2 personal-use days the fact does not state. */
export function personalUseUnknown(property: RentalFactValue): boolean {
  return isRealEstate(property) && property.personalUseDays === undefined;
}

const rents = (property: RentalFactValue) =>
  rentsReported(property) ? roundDollars(property.rentsReceived) : undefined;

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
  const result = line18(property);
  if (result.kind !== "amount" || (line44(property.depreciation) ?? 0) > 0) return undefined;
  return { amount: result.amount };
}

const expense = (property: RentalFactValue, key: ExpenseKey) => {
  if (!expensesAsStated(property)) return undefined;
  if (key === "depreciationOrDepletion") return knownLine18(property)?.amount;
  return roundDollars(property.expenses?.[key]);
};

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
function totalExpenses(property: RentalFactValue) {
  if (!expensesAsStated(property) || knownLine18(property) === undefined) return undefined;
  return sumOrBlank(...EXPENSE_LINES.map(([, key]) => expense(property, key)));
}

/* Line 3 and 4 less line 20, before the at-risk rules; undefined when blank or blocked. */
export function netIncomeOrLoss(property: RentalFactValue): number | undefined {
  if (!rentsReported(property) || !expensesAsStated(property)) return undefined;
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

/* Why the property's line 21 is a case the engine does not handle: Form 4562, or Form 6198. */
export const rentalLine21Gap = (property: RentalFactValue) =>
  rentalDepreciationGap(property) ?? rentalAtRiskGap(property);

/*
 * Line 21 as its binding computes it, from the fact alone: undefined while it
 * waits or is a gap. The K-1 passive limit reads it for Form 8582's rows.
 */
export function line21Amount(property: RentalFactValue): number | undefined {
  return rentalLine21Gap(property) ? undefined : incomeOrLoss(property);
}

// One "Other (list)" box serves all three columns; several are labeled by column.
export function otherExpenseDescription(info: ScheduleEFilingInfo) {
  const others = (info.rentalProperties ?? []).filter(
    (property) => (property.value.expenses?.other ?? 0) > 0,
  );
  if (others.length === 0) return undefined;
  if (others.some((property) => !property.value.expenses?.otherDescription)) return undefined;
  if (others.length === 1) return others[0].value.expenses?.otherDescription;
  return others
    .map(
      (property) =>
        `${property.column.toUpperCase()}: ${property.value.expenses?.otherDescription}`,
    )
    .join("; ");
}

/* Lines 3–21 for one column; an empty column stays blank. */
export function partIColumnBindings(column: PropertyColumn): PartIBindings {
  const amount =
    (line: (property: RentalFactValue) => number | undefined): Fn =>
    (_, info) => {
      const property = info.rentalProperties?.find((entry) => entry.column === column)?.value;
      return property ? line(property) : undefined;
    };
  // MANUAL EDIT: a Form 4562 case the engine does not handle makes lines 18, 20 and 21 unsupported; a Form 6198 case, line 21.
  const withGap =
    (gapOf: (property: RentalFactValue) => string | undefined) =>
    (line: (property: RentalFactValue) => number | undefined): Fn =>
    (form, info) => {
      const property = info.rentalProperties?.find((entry) => entry.column === column)?.value;
      const gap = property ? gapOf(property) : undefined;
      return gap ? unsupported(gap) : amount(line)(form, info);
    };
  const afterDepreciation = withGap(rentalDepreciationGap);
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
          ? withGap(buildingDeductionGap)(read)
          : amount(read);
  }
  return out as PartIBindings;
}
