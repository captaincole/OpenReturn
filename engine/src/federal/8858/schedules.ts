/*
 * The schedules of one Form 8858, figured from the entity's answers: Schedule
 * C's two columns, Schedule F, Schedule H with its translation, and Schedule
 * J's rows. A line whose rate the engine cannot find holds the gap instead.
 */

import type {
  AccountingPeriod,
  ForeignDisregardedEntityFactValue,
  ForeignEntityIncomeTax,
  IncomeStatementAmounts,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import {
  balanceSheetLines,
  earningsLines,
  incomeStatementLines,
  taxTotals,
  type BalanceSheetLines,
  type EarningsLines,
  type IncomeStatementLines,
  type TaxTotals,
} from "./lines.js";
import {
  averageRate,
  spotRate,
  translated,
  US_DOLLAR,
  type TranslationRate,
} from "./translation.js";

export interface Gap {
  gap: string;
}

export interface ScheduleCFigures {
  /* The box above line 1: the dollars are translated at the average rate. */
  averageRateBox: boolean;
  /* The functional currency column; blank when the functional currency is the U.S. dollar. */
  functional?: IncomeStatementLines;
  /* The U.S. dollar column. */
  dollars?: IncomeStatementLines | Gap;
}

export type ScheduleHFigures =
  | {
      lines: EarningsLines;
      /* Line 7. */
      dollars: number | Gap;
      /* Line 8; blank when no rate translates line 7. */
      rate?: string | Gap;
    }
  | Gap;

export interface ScheduleJRow {
  country: string;
  foreignTaxYearEnd: string;
  amount: number;
  rate: string;
  dollars: number;
  category: ForeignEntityIncomeTax["category"];
}

export type ScheduleJFigures = { rows: ScheduleJRow[]; totals: TaxTotals } | Gap;

/* The form's three rows of Schedule J: more go on an attached sheet, which the engine does not write. */
export const SCHEDULE_J_ROWS = 3;

/* The entity translates into dollars: a functional currency other than the dollar, and not DASTM. */
export const translatesToDollars = (entity: ForeignDisregardedEntityFactValue): boolean =>
  entity.functionalCurrency !== US_DOLLAR && entity.usesDastm !== true;

/*
 * A hyperinflationary FDE or FB of a non-USD foreign corporation must use the
 * foreign corporation's functional currency and apply 26 CFR 1.985-3
 * substituting that currency for U.S. dollars (26 CFR 1.985-1(b)(2)(ii)(B)(1);
 * irs-8858-inst-2025::sec::line-1j-functional-currency::b01). The engine models
 * only U.S. dollar DASTM, not foreign-currency DASTM substitution.
 */
export const isNonUsdDastm = (entity: ForeignDisregardedEntityFactValue): boolean =>
  entity.usesDastm === true &&
  (entity.functionalCurrency !== US_DOLLAR ||
    (entity.taxOwner.kind === "cfc" && entity.taxOwner.party.functionalCurrency !== US_DOLLAR));

export const NON_USD_DASTM_GAP =
  "Hyperinflationary DASTM in a non-U.S. dollar functional currency (26 CFR 1.985-1(b)(2)(ii)(B)(1)) is not supported: the engine models only U.S. dollar DASTM.";

const AMOUNT_FIELDS: ReadonlyArray<keyof IncomeStatementAmounts> = [
  "grossReceipts",
  "costOfGoodsSold",
  "dividends",
  "interest",
  "rentsRoyaltiesLicenseFees",
  "services",
  "currencyGainLoss",
  "otherIncome",
  "deductions",
  "incomeTaxExpense",
  "otherAdjustments",
];

/* Each functional currency line translated at the rate, one line at a time; the totals then add the dollar lines. */
function translatedAmounts(
  amounts: IncomeStatementAmounts,
  rate: TranslationRate,
): IncomeStatementAmounts | Gap {
  if (!rate.ok) return { gap: rate.gap };
  const dollars: IncomeStatementAmounts = {};
  for (const field of AMOUNT_FIELDS) {
    const amount = amounts[field];
    if (amount !== undefined) dollars[field] = translated(amount, rate.rate);
  }
  return dollars;
}

const linesOf = (amounts: IncomeStatementAmounts | Gap | undefined) =>
  amounts === undefined || "gap" in amounts ? amounts : incomeStatementLines(amounts);

/*
 * Schedule C: "If the functional currency is the U.S. dollar, complete only
 * the U.S. dollars column" (irs-8858-face-2025::sec::face-page-2::b01). A DASTM
 * entity's functional column holds the local currency and its dollar column
 * the U.S. GAAP translation (schedule-c-income-statement::b01).
 */
export function scheduleCFigures(
  entity: ForeignDisregardedEntityFactValue,
  rate: TranslationRate,
): ScheduleCFigures | undefined {
  const statement = entity.incomeStatement;
  if (statement === undefined) return undefined;
  if (entity.functionalCurrency === US_DOLLAR && entity.usesDastm !== true) {
    return { averageRateBox: false, dollars: incomeStatementLines(statement.functionalCurrency) };
  }
  const functional = incomeStatementLines(statement.functionalCurrency);
  if (isNonUsdDastm(entity)) {
    return { averageRateBox: false, functional, dollars: { gap: NON_USD_DASTM_GAP } };
  }
  const averageRateBox = translatesToDollars(entity) && statement.translation === "average_rate";
  const dollars = averageRateBox
    ? translatedAmounts(statement.functionalCurrency, rate)
    : statement.usDollars;
  return { averageRateBox, functional, dollars: linesOf(dollars) };
}

export function scheduleFFigures(
  entity: ForeignDisregardedEntityFactValue,
): { beginning: BalanceSheetLines; end: BalanceSheetLines } | undefined {
  const sheet = entity.balanceSheet;
  return (
    sheet && { beginning: balanceSheetLines(sheet.beginning), end: balanceSheetLines(sheet.end) }
  );
}

/*
 * Schedule H line 1: on DASTM "the U.S. dollar GAAP income or loss from line
 * 14 of Schedule C" (schedule-h-current-earnings-and::b01); with books kept in
 * the functional currency under U.S. GAAP, "the functional currency GAAP
 * income or loss from line 14 of Schedule C" (lines-2-and-3::b01); else the
 * net income per the foreign books.
 */
function scheduleHLine1(entity: ForeignDisregardedEntityFactValue): number | undefined {
  const earnings = entity.earnings;
  const statement = entity.incomeStatement;
  if (entity.usesDastm === true) {
    const dollars = statement?.usDollars;
    return dollars === undefined ? undefined : incomeStatementLines(dollars).line14;
  }
  if (earnings?.booksInUsGaap !== true) return earnings?.netIncomePerForeignBooks;
  return statement === undefined
    ? undefined
    : incomeStatementLines(statement.functionalCurrency).line14;
}

/*
 * Line 7: "the functional currency amount translated into U.S. dollars at the
 * average exchange rate for the FDE's or FB's tax year"; "If the FDE or FB
 * uses DASTM, enter on line 7 the same amount entered on line 6"
 * (irs-8858-inst-2025::sec::line-7::b01). An entity whose functional currency
 * is the dollar has no rate to enter: line 7 is line 6 and line 8 is blank.
 */
export function scheduleHFigures(
  entity: ForeignDisregardedEntityFactValue,
  rate: TranslationRate,
): ScheduleHFigures | undefined {
  if (isNonUsdDastm(entity)) {
    return entity.earnings === undefined ? undefined : { gap: NON_USD_DASTM_GAP };
  }
  const line1 = scheduleHLine1(entity);
  if (entity.earnings === undefined || line1 === undefined) return undefined;
  const dastm = entity.usesDastm === true ? entity.earnings.dastmGainLoss : undefined;
  const lines = earningsLines(line1, entity.earnings.adjustments ?? [], dastm);
  if (!translatesToDollars(entity)) return { lines, dollars: lines.line6 };
  if (!rate.ok) return { lines, dollars: { gap: rate.gap }, rate: { gap: rate.gap } };
  return { lines, dollars: translated(lines.line6, rate.rate), rate: rate.printed };
}

/*
 * Schedule J columns (c) to (e): "Translate these amounts into U.S. dollars
 * (column (e)) at the average exchange rate for the tax year to which the tax
 * relates (column (d)) unless one of the exceptions below applies", then "the
 * exchange rate in effect on the date the foreign entity paid the tax"
 * (schedule-j-income-taxes-paid-or::b02), or the provisional year-end spot
 * rate for accrued-but-unpaid taxes under a section 986(a)(1)(D) election or
 * in an inflationary currency (26 CFR 1.986(a)-1(a)(2)(iii), (a)(2)(iv)(A)).
 */
function scheduleJRow(tax: ForeignEntityIncomeTax, period: AccountingPeriod): ScheduleJRow | Gap {
  const rate =
    tax.paidOnForSpotRate !== undefined
      ? spotRate(tax.currency, tax.paidOnForSpotRate)
      : tax.useProvisionalYearEndRate === true
        ? spotRate(tax.currency, period.end)
        : averageRate(tax.currency, period);
  if (!rate.ok) return { gap: rate.gap };
  const amount = roundDollars(tax.amount);
  return {
    country: tax.country,
    foreignTaxYearEnd: tax.foreignTaxYearEnd,
    amount,
    rate: rate.printed,
    dollars: translated(amount, rate.rate),
    category: tax.category,
  };
}

export function scheduleJFigures(
  taxes: ReadonlyArray<ForeignEntityIncomeTax>,
  period: AccountingPeriod,
): ScheduleJFigures {
  if (taxes.length > SCHEDULE_J_ROWS) {
    return {
      gap: `Schedule J has ${SCHEDULE_J_ROWS} rows and the entity has ${taxes.length} income taxes: the rest go on an attached sheet "that conforms with the IRS version" (irs-8858-inst-2025::sec::specific-instructions::b01), which the engine does not write.`,
    };
  }
  const rows: ScheduleJRow[] = [];
  for (const tax of taxes) {
    const row = scheduleJRow(tax, period);
    if ("gap" in row) return row;
    rows.push(row);
  }
  return { rows, totals: taxTotals(rows) };
}
