/*
 * Schedule C, the income statement, in both currencies, and Schedule F, the
 * balance sheet, in U.S. dollars. The filer states each entry line; the
 * engine adds the form's totals (lines.ts).
 *
 * DECISION (2026-11-29, by the author, 5471-1): the U.S. dollar amounts of
 * Schedules C and F are the filer's stated translation, not the engine's.
 * Schedule C says "report each amount in U.S. dollars translated from
 * functional currency (using GAAP translation rules)" (irs-5471-face-2025,
 * page 3; irs-5471-inst-2025::sec::schedule-c::b01: "translate using U.S. GAAP
 * translation principles"), and Schedule F the same for the balance sheet
 * (::schedule-f::b01). The engine's own rates are the Federal Reserve H.10
 * daily rate and the IRS yearly average (currency/rates.ts), and "you must
 * use the method specified in these instructions"
 * (::other-reporting-requirements::b01). GAAP translation uses the rate of
 * each transaction's date or a weighted average for the period, and the
 * year-end rate or historical rates for a balance sheet; neither engine table
 * is that rate for the corporation's own books, so the filer's books give the
 * dollars and the engine only adds them.
 */

import type { ForeignCorporationAmount, ForeignCorporationBalance } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { completedCopy, type Bindings, type Fn } from "./copy.js";
import {
  needsScheduleCFunctionalCurrency,
  type Form5471Copy,
  type Form5471Need,
} from "./corporations.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import {
  ASSET_LINES,
  LIABILITY_AND_EQUITY_LINES,
  balanceSheetTotals,
  incomeStatementTotals,
  type BalanceSheetColumn,
  type BalanceSheetEntry,
  type IncomeStatementColumn,
  type IncomeStatementEntry,
  type IncomeStatementTotals,
} from "./lines.js";

/* The field stem of each Schedule C entry line (catalog.json). */
const INCOME_STATEMENT_FIELDS: Record<IncomeStatementEntry, string> = {
  grossReceipts: "1a_gross_receipts_sales",
  returnsAndAllowances: "1b_returns_allowances",
  costOfGoodsSold: "2_cost_of_goods_sold",
  dividends: "4_dividends",
  interest: "5_interest_income",
  grossRents: "6a_gross_rents",
  grossRoyalties: "6b_gross_royalties_license_fees",
  capitalAssetGainOrLoss: "7_net_gain_capital_assets",
  currencyGainUnrealized: "8a_currency_gain_unrealized",
  currencyGainRealized: "8b_currency_gain_realized",
  otherIncome: "9_other_income",
  compensation: "11_compensation_not_deducted_elsewhere",
  rentsPaid: "12a_rents_expense",
  royaltiesPaid: "12b_royalties_license_fees_expense",
  interestPaid: "13_interest_expense",
  depreciation: "14_depreciation_not_deducted_elsewhere",
  depletion: "15_depletion",
  taxes: "16_taxes",
  otherDeductions: "17_other_deductions",
  unusualItems: "20_unusual_infrequent_items",
  incomeTaxCurrent: "21a_income_tax_expense_current",
  incomeTaxDeferred: "21b_income_tax_expense_deferred",
  translationAdjustments: "23a_currency_translation_adjustments",
  otherComprehensiveIncome: "23b_other_comprehensive_income_other",
  incomeTaxOnOtherComprehensiveIncome: "23c_income_tax_expense_oci",
};

const INCOME_STATEMENT_TOTAL_FIELDS: Record<keyof IncomeStatementTotals, string> = {
  line1c: "1c_net_receipts",
  line3: "3_gross_profit",
  line10: "10_total_income",
  line18: "18_total_deductions",
  line19: "19_net_income_before_unusual_items",
  line22: "22_net_income_per_books",
  line24: "24_other_comprehensive_income_net",
};

interface CurrencyColumn {
  suffix: string;
  need: Form5471Need;
  amount: (line: ForeignCorporationAmount) => number | undefined;
  /* "If the functional currency is the U.S. dollar, complete only the U.S. Dollars column." */
  printsFor: (copy: Form5471Copy) => boolean;
}

const COLUMNS: readonly CurrencyColumn[] = [
  {
    suffix: "functional_currency",
    need: "schedule_c_functional_currency",
    amount: (line) => line.functionalCurrency,
    printsFor: (copy) => needsScheduleCFunctionalCurrency(copy.fact, copy.usesDastm),
  },
  {
    suffix: "us_dollars",
    need: "schedule_c_us_dollars",
    amount: (line) => line.usDollars,
    printsFor: () => true,
  },
];

/* One Schedule C column of the copy, each stated line rounded; undefined when the column does not print yet. */
function incomeStatementColumn(
  info: Form5471FilingInfo,
  column: CurrencyColumn,
): IncomeStatementColumn | undefined {
  const copy = completedCopy(info, "schedulesCAndF", ["schedule_c", column.need]);
  const statement = copy?.fact.incomeStatement;
  if (copy === undefined || statement === undefined || !column.printsFor(copy)) return undefined;
  const entries = Object.entries(statement) as Array<
    [IncomeStatementEntry, ForeignCorporationAmount]
  >;
  return Object.fromEntries(
    entries.map(([line, amount]) => [line, roundDollars(column.amount(amount))]),
  ) as IncomeStatementColumn;
}

function scheduleCBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (const column of COLUMNS) {
    const entries = Object.entries(INCOME_STATEMENT_FIELDS) as Array<
      [IncomeStatementEntry, string]
    >;
    for (const [line, stem] of entries) {
      out[`2.schedule_c.${stem}_${column.suffix}`] = (_, info) =>
        incomeStatementColumn(info, column)?.[line];
    }
    const totals = Object.entries(INCOME_STATEMENT_TOTAL_FIELDS) as Array<
      [keyof IncomeStatementTotals, string]
    >;
    for (const [line, stem] of totals) {
      out[`2.schedule_c.${stem}_${column.suffix}`] = (_, info) => {
        const amounts = incomeStatementColumn(info, column);
        return amounts === undefined ? undefined : incomeStatementTotals(amounts)[line];
      };
    }
  }
  return out as Bindings;
}

/* The field stem of each Schedule F line (catalog.json). */
const BALANCE_SHEET_FIELDS: Record<BalanceSheetEntry, string> = {
  cash: "1_cash",
  tradeReceivables: "2a_trade_notes_accounts_receivable",
  badDebtAllowance: "2b_allowance_bad_debts",
  derivativeAssets: "3_derivatives",
  inventories: "4_inventories",
  otherCurrentAssets: "5_other_current_assets",
  loansToShareholders: "6_loans_to_shareholders",
  investmentInSubsidiaries: "7_investment_in_subsidiaries",
  otherInvestments: "8_other_investments",
  depreciableAssets: "9a_buildings_depreciable_assets",
  accumulatedDepreciation: "9b_accumulated_depreciation",
  depletableAssets: "10a_depletable_assets",
  accumulatedDepletion: "10b_accumulated_depletion",
  land: "11_land",
  goodwill: "12a_goodwill",
  organizationCosts: "12b_organization_costs",
  otherIntangibles: "12c_patents_trademarks_other_intangibles",
  accumulatedAmortization: "12d_accumulated_amortization",
  otherAssets: "13_other_assets",
  accountsPayable: "15_accounts_payable",
  otherCurrentLiabilities: "16_other_current_liabilities",
  derivativeLiabilities: "17_derivatives",
  loansFromShareholders: "18_loans_from_shareholders",
  otherLiabilities: "19_other_liabilities",
  preferredStock: "20a_preferred_stock",
  commonStock: "20b_common_stock",
  paidInCapital: "21_paid_in_capital_surplus",
  retainedEarnings: "22_retained_earnings",
  treasuryStock: "23_cost_of_treasury_stock",
};

interface BalanceColumn {
  suffix: "col_a" | "col_b";
  amount: (line: ForeignCorporationBalance) => number | undefined;
}

const BALANCE_COLUMNS: readonly BalanceColumn[] = [
  { suffix: "col_a", amount: (line) => line.beginning },
  { suffix: "col_b", amount: (line) => line.end },
];

/* One Schedule F column of the copy, each stated line rounded; undefined when Schedule F does not print yet. */
function balanceSheetColumn(
  info: Form5471FilingInfo,
  column: BalanceColumn,
): BalanceSheetColumn | undefined {
  const sheet = completedCopy(info, "schedulesCAndF", ["schedule_f"])?.fact.balanceSheet;
  if (sheet === undefined) return undefined;
  const lines = [...ASSET_LINES, ...LIABILITY_AND_EQUITY_LINES];
  return Object.fromEntries(
    lines.map((line) => {
      const stated = sheet[line];
      return [line, stated === undefined ? undefined : roundDollars(column.amount(stated))];
    }),
  ) as BalanceSheetColumn;
}

function scheduleFBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (const column of BALANCE_COLUMNS) {
    const entries = Object.entries(BALANCE_SHEET_FIELDS) as Array<[BalanceSheetEntry, string]>;
    for (const [line, stem] of entries) {
      out[`3.schedule_f.${stem}_${column.suffix}`] = (_, info) =>
        balanceSheetColumn(info, column)?.[line];
    }
    const total =
      (pick: "line14" | "line24"): Fn =>
      (_, info) => {
        const amounts = balanceSheetColumn(info, column);
        return amounts === undefined ? undefined : balanceSheetTotals(amounts)[pick];
      };
    out[`3.schedule_f.14_total_assets_${column.suffix}`] = total("line14");
    out[`3.schedule_f.24_total_liabilities_shareholders_equity_${column.suffix}`] = total("line24");
  }
  return out as Bindings;
}

export const statementBindings: Bindings = {
  ...scheduleCBindings(),
  ...scheduleFBindings(),
};
