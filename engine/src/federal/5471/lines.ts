/*
 * Form 5471's own arithmetic, pure: which schedules a category completes, the
 * Schedule C and Schedule F totals, and the Schedule I amounts that reach an
 * individual's return. Every amount is rounded to whole units before it adds
 * (AGENTS.md, whole-dollar rounding), so a total is the sum of printed lines.
 */

import type {
  ForeignCorporationBalanceSheet,
  ForeignCorporationFilerCategory,
  ForeignCorporationIncomeStatement,
  ForeignCorporationShareholderIncome,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";

/*
 * The chart "Filing Requirements for Categories of Filers" (instructions page 8,
 * irs-5471-inst-2025::sec::schedule-a::b01): the categories that complete each
 * schedule printed inside Form 5471. Every category completes the identifying
 * information on page 1. The specific instructions say the same:
 * "Category 3 and 4 filers must complete Schedule B, Part I" (::part-i::b01),
 * "Category 1a, 1c, 3, 4, 5a, and 5c filers must complete Part II" (::part-ii::b01),
 * "Category 1b and 5b filers are not required to file Schedule G" (::schedule-g::b01),
 * and "A separate Schedule I must be filed by or for each Category 4, 5a, or
 * 5b U.S. shareholder" (::schedule-i::b01).
 */
export const SCHEDULE_CATEGORIES = {
  scheduleA: ["3", "4"],
  scheduleBPartI: ["3", "4"],
  scheduleBPartII: ["1a", "1c", "3", "4", "5a", "5c"],
  schedulesCAndF: ["3", "4"],
  scheduleG: ["1c", "3", "4", "5a", "5c"],
  scheduleI: ["4", "5a", "5b"],
} as const satisfies Record<string, readonly ForeignCorporationFilerCategory[]>;

export type InsideSchedule = keyof typeof SCHEDULE_CATEGORIES;

export type RequiredSchedules = Record<InsideSchedule, boolean>;

const INSIDE_SCHEDULES = Object.keys(SCHEDULE_CATEGORIES) as InsideSchedule[];

/* The schedules the filer's categories complete; a dormant corporation's summary filing completes page 1 only. */
export function requiredSchedules(
  categories: readonly ForeignCorporationFilerCategory[],
  dormantSummaryFiling: boolean,
): RequiredSchedules {
  const entries = INSIDE_SCHEDULES.map((schedule) => {
    const completers: readonly string[] = SCHEDULE_CATEGORIES[schedule];
    const required =
      !dormantSummaryFiling && categories.some((category) => completers.includes(category));
    return [schedule, required];
  });
  return Object.fromEntries(entries) as RequiredSchedules;
}

/*
 * Item B: "If you satisfy the requirements of both Category 4 and Category 5a
 * filers, only check the box for Category 4 and leave the box for Category 5a
 * blank" (irs-5471-inst-2025::sec::item-b-category-of-filer::b01).
 */
export function checkedCategories(
  categories: readonly ForeignCorporationFilerCategory[],
): Set<ForeignCorporationFilerCategory> {
  const checked = new Set(categories);
  if (checked.has("4")) checked.delete("5a");
  return checked;
}

/* The Schedule C entry lines, in form order (1c, 3, 10, 18, 19, 22 and 24 are figured). */
export type IncomeStatementEntry = keyof ForeignCorporationIncomeStatement;

/* One column of Schedule C: each entry line, rounded; a line with no amount is absent. */
export type IncomeStatementColumn = Partial<Record<IncomeStatementEntry, number>>;

export interface IncomeStatementTotals {
  line1c: number;
  line3: number;
  line10: number;
  line18: number;
  line19: number;
  line22: number;
  line24: number;
}

/*
 * The Schedule C totals of one column, as the form prints them:
 * 1c = 1a − 1b; 3 = 1c − 2; 10 = lines 3 through 9; 18 = lines 11 through 17;
 * 19 = 10 − 18; 22 combines lines 19 through 21b, an income tax expense
 * subtracted and a benefit added (irs-5471-inst-2025::sec::line-21::b01);
 * 24 = 23a + 23b − 23c (irs-5471-face-2025, page 3).
 */
export function incomeStatementTotals(column: IncomeStatementColumn): IncomeStatementTotals {
  const line1c = sum(column.grossReceipts) - sum(column.returnsAndAllowances);
  const line3 = line1c - sum(column.costOfGoodsSold);
  const line10 = sum(
    line3,
    column.dividends,
    column.interest,
    column.grossRents,
    column.grossRoyalties,
    column.capitalAssetGainOrLoss,
    column.currencyGainUnrealized,
    column.currencyGainRealized,
    column.otherIncome,
  );
  const line18 = sum(
    column.compensation,
    column.rentsPaid,
    column.royaltiesPaid,
    column.interestPaid,
    column.depreciation,
    column.depletion,
    column.taxes,
    column.otherDeductions,
  );
  const line19 = line10 - line18;
  const line22 =
    line19 +
    sum(column.unusualItems) -
    sum(column.incomeTaxCurrent) -
    sum(column.incomeTaxDeferred);
  const line24 =
    sum(column.translationAdjustments, column.otherComprehensiveIncome) -
    sum(column.incomeTaxOnOtherComprehensiveIncome);
  return { line1c, line3, line10, line18, line19, line22, line24 };
}

/* The Schedule F lines, in form order (14 and 24 are figured). */
export type BalanceSheetEntry = keyof ForeignCorporationBalanceSheet;

/* One column of Schedule F: each line, rounded; a line with no amount is absent. */
export type BalanceSheetColumn = Partial<Record<BalanceSheetEntry, number>>;

/* The lines the form prints in parentheses, and line 23 ("Less cost of treasury stock"): each subtracts. */
const ASSET_SUBTRACTIONS: readonly BalanceSheetEntry[] = [
  "badDebtAllowance",
  "accumulatedDepreciation",
  "accumulatedDepletion",
  "accumulatedAmortization",
];

export const ASSET_LINES: readonly BalanceSheetEntry[] = [
  "cash",
  "tradeReceivables",
  "badDebtAllowance",
  "derivativeAssets",
  "inventories",
  "otherCurrentAssets",
  "loansToShareholders",
  "investmentInSubsidiaries",
  "otherInvestments",
  "depreciableAssets",
  "accumulatedDepreciation",
  "depletableAssets",
  "accumulatedDepletion",
  "land",
  "goodwill",
  "organizationCosts",
  "otherIntangibles",
  "accumulatedAmortization",
  "otherAssets",
];

export const LIABILITY_AND_EQUITY_LINES: readonly BalanceSheetEntry[] = [
  "accountsPayable",
  "otherCurrentLiabilities",
  "derivativeLiabilities",
  "loansFromShareholders",
  "otherLiabilities",
  "preferredStock",
  "commonStock",
  "paidInCapital",
  "retainedEarnings",
  "treasuryStock",
];

/*
 * Schedule F line 14, total assets: lines 1 through 13, less lines 2b, 9b,
 * 10b and 12d. Line 24: lines 15 through 22, less line 23 (irs-5471-face-2025, page 4).
 */
export function balanceSheetTotals(column: BalanceSheetColumn): { line14: number; line24: number } {
  const signed = (line: BalanceSheetEntry) =>
    ASSET_SUBTRACTIONS.includes(line) ? -sum(column[line]) : sum(column[line]);
  const line14 = sum(...ASSET_LINES.map(signed));
  const equity = LIABILITY_AND_EQUITY_LINES.filter((line) => line !== "treasuryStock");
  const line24 = sum(...equity.map((line) => column[line])) - sum(column.treasuryStock);
  return { line14, line24 };
}

/*
 * Schedule I's amounts on an individual's Schedule 1 line 8n: "For a
 * noncorporate U.S. shareholder, enter the results" of lines 1 through 4
 * (irs-5471-inst-2025::sec::reporting-amounts-on-lines-1-through-4-on-your::b01).
 * Line 1a is blank for an individual and line 3 is reserved.
 *
 * DECISION (2026-11-29, by the author, 5471-2): line 4, factoring income, is
 * in line 8n. The Form 1040 instructions say "Enter on line 8n the sum of any
 * amounts reported on lines 1a through 1h and line 2 of your Forms 5471,
 * Schedule(s) I" (irs-1040-inst-2025::sec::line-8n::b01); the Form 5471
 * instructions put "lines 1c through 1h, 2, and 4" on the corporate line and
 * "the results" on line 8n for a noncorporate shareholder
 * (::reporting-amounts-on-lines-1-through-4-on-your::b01). The engine follows
 * the Form 5471 text, because line 8n is the section 951(a) inclusion of
 * "the corporation's subpart F income" by its own heading, line 4 is that
 * income, and no other text puts line 4 anywhere on the return.
 */
export function line8nAmount(income: Partial<ForeignCorporationShareholderIncome>): number {
  return sum(
    roundDollars(income.hybridDividendSubpartF),
    roundDollars(income.tieredExtraordinaryDisposition),
    roundDollars(income.tieredExtraordinaryReduction),
    roundDollars(income.foreignPersonalHoldingCompanyIncome),
    roundDollars(income.foreignBaseCompanySalesIncome),
    roundDollars(income.foreignBaseCompanyServicesIncome),
    roundDollars(income.otherSubpartFIncome),
    roundDollars(income.section956Amount),
    roundDollars(income.factoringIncome),
  );
}

/* Schedule I lines 5a through 5e: the dividends the shareholder received from the corporation. */
export function dividendsAmount(income: Partial<ForeignCorporationShareholderIncome>): number {
  return sum(
    roundDollars(income.section245AEligibleDividends),
    roundDollars(income.extraordinaryDispositionDividends),
    roundDollars(income.extraordinaryReductionDividends),
    roundDollars(income.section245AeDividends),
    roundDollars(income.otherDividends),
  );
}
