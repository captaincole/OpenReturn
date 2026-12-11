/*
 * Schedule E (Form 5471), Parts I and III: each row's figured boxes and the
 * totals, pure. Every amount is rounded to whole units before it adds
 * (AGENTS.md, whole-dollar rounding), so a total is the sum of printed boxes.
 */

import type {
  ExchangeRateElectionScope,
  ScheduleEDeemedPaidTax,
  ScheduleEDirectTax,
  ScheduleEDisallowedTax,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { combine, isGap, isWaiting, statedAmount, WAITING, type Cell } from "./cells.js";
import {
  averageRate,
  paymentDateRate,
  printedRate,
  rateText,
  US_DOLLAR,
  type RateResult,
  type TaxYear,
} from "./rates.js";

/* What a Part I, Section 1 row needs from the corporation. */
export interface CorporationTerms {
  functionalCurrency: string;
  /* The corporation's annual accounting period: its U.S. tax year. */
  period: TaxYear;
  /* Part II: a section 986(a)(1)(D) election is in effect. */
  exchangeRateElection: boolean;
  /* Scope of the section 986(a)(1)(D) election; absent means all nonfunctional currency taxes. */
  exchangeRateElectionScope?: ExchangeRateElectionScope;
}

export interface DirectTaxFigures {
  row: ScheduleEDirectTax;
  /* (f): the stated date, or the end of the corporation's annual accounting period. */
  usTaxYearEnd: string;
  incomeSubjectToTax: Cell; // (g)
  taxInLocalCurrency: Cell; // (j)
  rate: string | Unsupported | undefined; // (k)
  taxInDollars: Cell; // (l)
  taxInFunctionalCurrency: Cell; // (m)
}

const CALENDAR_END = "-12-31";
const CALENDAR_START = "-01-01";

/*
 * The U.S. tax year to which a tax relates (column (f)): the corporation's
 * annual accounting period, or the calendar year a December 31 date ends.
 * Another date has no tax year the engine can name.
 */
function taxYearOf(row: ScheduleEDirectTax, terms: CorporationTerms): TaxYear | undefined {
  const ending = row.usTaxYearEnd ?? terms.period.ending;
  if (ending === terms.period.ending) return terms.period;
  if (!ending.endsWith(CALENDAR_END)) return undefined;
  return { beginning: `${ending.slice(0, 4)}${CALENDAR_START}`, ending };
}

/*
 * Columns (k) and (l): "Translate the taxes entered in column (j) into dollars
 * at the average exchange rate for the tax year to which the tax relates
 * unless one of the exceptions below applies"; with an exception, "use the
 * exchange rate in effect on the date the foreign corporation paid the tax"
 * (irs-5471-inst-2025::sec::section-70352-of-public-law-119-21-139-stat-72-july::b02).
 * Exception 3 (the Part II section 986(a)(1)(D) election) applies ONLY to
 * taxes denominated in a nonfunctional currency (26 U.S.C. 986(a)(1)(D)(i);
 * 26 CFR 1.986(a)-1(a)(2)(iv)(A)-(B)), and accrued-but-unpaid taxes subject
 * to the election or inflationary currency rule translate at the provisional
 * year-end spot rate.
 */
export function usesPaymentDateRate(row: ScheduleEDirectTax, terms: CorporationTerms): boolean {
  const electionApplies =
    terms.exchangeRateElection &&
    row.localCurrency !== terms.functionalCurrency &&
    (terms.exchangeRateElectionScope !== "dollar_qbu_only" || row.attributableToDollarQbu === true);
  return row.rateException !== undefined || electionApplies;
}

export function directTaxRate(row: ScheduleEDirectTax, terms: CorporationTerms): RateResult {
  if (usesPaymentDateRate(row, terms)) {
    if (row.paidOn === undefined && row.useProvisionalYearEndRate === true) {
      const year = taxYearOf(row, terms);
      if (year === undefined) {
        return unsupported(
          `The tax relates to a U.S. tax year ending ${row.usTaxYearEnd}, which is neither the corporation's annual accounting period nor a calendar year.`,
        );
      }
      return paymentDateRate(row.localCurrency, year.ending);
    }
    return paymentDateRate(row.localCurrency, row.paidOn);
  }
  const year = taxYearOf(row, terms);
  if (year === undefined) {
    return unsupported(
      `The tax relates to a U.S. tax year ending ${row.usTaxYearEnd}, which is neither the corporation's annual accounting period nor a calendar year.`,
    );
  }
  return averageRate(row.localCurrency, year);
}

/* Column (l): "divide column (j) by column (k)", by the rate as printed. */
export function dollarsOfTax(local: number, rate: RateResult): Cell {
  if (typeof rate !== "number") return rate;
  return roundDollars(local / printedRate(rate));
}

/*
 * Column (m): "Enter the tax in functional currency"
 * (::section-70352-of-public-law-119-21-139-stat-72-july::b02).
 * The same currency needs no translation; a U.S. dollar functional currency
 * is column (l); any other pair is the filer's stated amount from the books.
 */
function functionalOf(
  row: ScheduleEDirectTax,
  terms: CorporationTerms,
  local: number,
  dollars: Cell,
): Cell {
  if (row.localCurrency === terms.functionalCurrency) return local;
  if (terms.functionalCurrency === US_DOLLAR) return dollars;
  return row.taxInFunctionalCurrency === undefined
    ? WAITING
    : statedAmount(row.taxInFunctionalCurrency);
}

export function directTaxFigures(
  row: ScheduleEDirectTax,
  terms: CorporationTerms,
): DirectTaxFigures {
  const local = roundDollars(row.taxInLocalCurrency);
  const rate = directTaxRate(row, terms);
  const dollars = dollarsOfTax(local, rate);
  return {
    row,
    usTaxYearEnd: row.usTaxYearEnd ?? terms.period.ending,
    incomeSubjectToTax: statedAmount(row.incomeSubjectToTax),
    taxInLocalCurrency: local,
    rate: typeof rate === "number" ? rateText(rate) : isGap(rate) ? rate : undefined,
    taxInDollars: dollars,
    taxInFunctionalCurrency: functionalOf(row, terms, local, dollars),
  };
}

export interface DeemedPaidFigures {
  row: ScheduleEDeemedPaidTax;
  ptepDistributed: number; // (f)
  ptepInGroup: number; // (g)
  groupTaxes: number; // (h)
  taxesDeemedPaid: Cell; // (i)
}

/*
 * Section 2 column (i): "(column (f)/column (g)) x column (h)", ratio capped
 * at 1, and zero whenever column (f) or column (g) is zero or less
 * (26 CFR 1.960-3(b)(4); form face; ::ptep-group-classification::b03).
 */
export function deemedPaidTaxes(distributed: number, inGroup: number, groupTaxes: number): Cell {
  if (distributed <= 0 || inGroup <= 0) return 0;
  return distributed >= inGroup
    ? roundDollars(groupTaxes)
    : roundDollars((distributed * groupTaxes) / inGroup);
}

export function deemedPaidFigures(row: ScheduleEDeemedPaidTax): DeemedPaidFigures {
  const ptepDistributed = roundDollars(row.ptepDistributed);
  const ptepInGroup = roundDollars(row.ptepInGroup);
  const groupTaxes = roundDollars(row.groupTaxes);
  return {
    row,
    ptepDistributed,
    ptepInGroup,
    groupTaxes,
    taxesDeemedPaid: deemedPaidTaxes(ptepDistributed, ptepInGroup, groupTaxes),
  };
}

/* Part III columns (c) to (h), in form order. */
export const DISALLOWED_COLUMNS = [
  "section901j",
  "section901kl",
  "section901m",
  "usTaxes",
  "suspended",
  "other",
] as const satisfies ReadonlyArray<keyof ScheduleEDisallowedTax>;

export type DisallowedColumn = (typeof DISALLOWED_COLUMNS)[number];

export interface DisallowedFigures {
  row: ScheduleEDisallowedTax;
  amounts: Record<DisallowedColumn, Cell>;
  total: Cell; // (i)
}

/* Part III column (i): "enter the total amount for each payor in columns (c) through (h)" (::part-iii-taxes-for-which-foreign-tax-credit-is::b03). */
export function disallowedFigures(row: ScheduleEDisallowedTax): DisallowedFigures {
  const amounts = Object.fromEntries(
    DISALLOWED_COLUMNS.map((column) => [column, statedAmount(row[column])]),
  ) as Record<DisallowedColumn, Cell>;
  return { row, amounts, total: combine(...Object.values(amounts)) };
}

/* An amount in functional currency, in U.S. dollars at the average rate (Part III line 4, ::line-4-2::b01). */
export function dollarsAtAverage(amount: Cell, rate: RateResult): Cell {
  if (amount === undefined || isGap(amount) || isWaiting(amount)) return amount;
  if (typeof rate !== "number") return rate;
  return roundDollars(amount / rate);
}
