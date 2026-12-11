/*
 * Line 7's U.S. dollars when some tested foreign income taxes are translated
 * at the rate of the day they were paid, not the average rate. Section
 * 986(a)(1)(A) translates foreign income taxes "by using the average exchange
 * rate for the taxable year to which such taxes relate", and (B) to (D) and
 * (a)(2) send a tax paid before the year, a tax paid more than 2 years after
 * it, a tax in an inflationary currency and a tax under the (D) election to
 * "the exchange rates as of the time such taxes were paid"
 * (usc-26-2025::sec::s986::a-1-A to a-2). Schedule E already lists each tax
 * with its exception and payment date and translates it at the H.10 rate of
 * that day (5471-schedule-e/lines.ts); line 7 reads those rows.
 */

import {
  getForeignCorporationScheduleEFacts,
  getForeignDisregardedEntityFacts,
  type ForeignCorporationFactValue,
  type ForeignCorporationScheduleEValue,
  type ScheduleEDirectTax,
} from "../../facts/index.js";
import { roundDollars, sum, type UnitsPerDollar } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { isGap, isWaiting } from "../5471-schedule-e/cells.js";
import { withEntityTaxes } from "../5471-schedule-e/entityTaxes.js";
import {
  directTaxFigures,
  usesPaymentDateRate,
  type CorporationTerms,
} from "../5471-schedule-e/lines.js";
import { fourPlaces } from "./conversion.js";
import { wholeDollarsOf } from "./lines.js";

/* Line 7's dollars and the rate its Conversion Rate column prints; a gap; or waiting for a Schedule E answer. */
export type Line7Translation =
  | { ok: true; dollars: number; printed: string }
  | { ok: false; gap: string }
  | { ok: false; waiting: true };

const SPOT_FLAG_WITHOUT_ROWS =
  "The Schedule I-1 answers say a tested foreign income tax on line 7 is translated at the rate of its payment date (section 986(a)(1)(B) to (D)), but the corporation's Schedule E lists no tested-group tax with an exception or under the section 986(a)(1)(D) election: record each such tax on Schedule E with its exception and payment date.";

function termsOf(
  corporation: ForeignCorporationFactValue,
  scheduleE: ForeignCorporationScheduleEValue,
): CorporationTerms {
  return {
    functionalCurrency: corporation.functionalCurrency,
    period: { beginning: corporation.periodBeginning, ending: corporation.periodEnding },
    exchangeRateElection: scheduleE.exchangeRateElection === true,
    exchangeRateElectionScope: scheduleE.exchangeRateElectionScope,
  };
}

/* The corporation's Schedule E as Schedule E figures it: its rows and those of the entities it owns (entityTaxes.ts). */
export interface CorporationScheduleE {
  key: string;
  answers: ForeignCorporationScheduleEValue;
  /* The keys whose answers Schedule E still waits for. */
  waitingOn: string[];
}

export function corporationScheduleE(
  inputs: ResolverInputs,
  slug: string,
  corporation: ForeignCorporationFactValue,
): CorporationScheduleE | undefined {
  const stated = getForeignCorporationScheduleEFacts(inputs.facts).find(
    (fact) => fact.slug === slug,
  );
  if (stated === undefined) return undefined;
  const fdes = getForeignDisregardedEntityFacts(inputs.facts);
  const terms = termsOf(corporation, stated.value);
  return { key: stated.key, ...withEntityTaxes({ fact: corporation }, stated.value, fdes, terms) };
}

/* The tested-group taxes of Schedule E Part I, Section 1 that take a payment-date rate. */
export function paymentDateTestedTaxes(
  corporation: ForeignCorporationFactValue,
  scheduleE: ForeignCorporationScheduleEValue | undefined,
): ScheduleEDirectTax[] {
  if (scheduleE === undefined) return [];
  const terms = termsOf(corporation, scheduleE);
  const rows = scheduleE.categories.flatMap((category) => category.directTaxes ?? []);
  return rows.filter(
    (row) =>
      row.group === "tested" &&
      roundDollars(row.taxInLocalCurrency) !== 0 &&
      usesPaymentDateRate(row, terms),
  );
}

/*
 * DECISION (2026-12-11, by the author, 5471-schedule-i-1-3): line 7 "must be
 * converted from functional currency to U.S. dollars using the average
 * exchange rate for the year of the CFC. See section 986"
 * (irs-5471-inst-2025::sec::line-7-2::b01), but section 986(a)(1)(B) to (D)
 * and (a)(2) translate some taxes at the payment-date rate
 * (usc-26-2025::sec::s986::a-1-B, ::a-2), as Schedule E column (k) does
 * (::section-70352-of-public-law-119-21-139-stat-72-july::b02). The engine
 * follows the statute the line cites: each such tax is its Schedule E dollars
 * (column (l)), the rest of line 7 is translated at the average rate, and the
 * Conversion Rate column prints the rate those dollars imply (line 7 divided
 * by its dollars, four places), since one average rate no longer converts it.
 */
export function line7Translation(
  line7: number,
  averageRate: UnitsPerDollar,
  corporation: ForeignCorporationFactValue,
  scheduleE: ForeignCorporationScheduleEValue | undefined,
  flaggedBySchedule: boolean,
): Line7Translation | undefined {
  const rows = paymentDateTestedTaxes(corporation, scheduleE);
  if (rows.length === 0)
    return flaggedBySchedule ? { ok: false, gap: SPOT_FLAG_WITHOUT_ROWS } : undefined;
  const terms = termsOf(corporation, scheduleE!);
  const functionalAmounts: number[] = [];
  const dollarAmounts: number[] = [];
  for (const row of rows) {
    const figures = directTaxFigures(row, terms);
    for (const cell of [figures.taxInDollars, figures.taxInFunctionalCurrency]) {
      if (isGap(cell)) return { ok: false, gap: cell.reason };
      if (isWaiting(cell) || cell === undefined) return { ok: false, waiting: true };
    }
    functionalAmounts.push(figures.taxInFunctionalCurrency as number);
    dollarAmounts.push(figures.taxInDollars as number);
  }
  const atPaymentDate = sum(...functionalAmounts);
  if (atPaymentDate > line7) {
    return {
      ok: false,
      gap: `The corporation's Schedule E lists ${atPaymentDate} of tested-group taxes (in functional currency) translated at payment-date rates, more than line 7's ${line7}: line 7 holds the tested foreign income taxes, so the two must agree.`,
    };
  }
  const dollars = wholeDollarsOf(line7 - atPaymentDate, averageRate) + sum(...dollarAmounts);
  const printed = dollars === 0 ? fourPlaces(averageRate) : fourPlaces(line7 / dollars);
  return { ok: true, dollars, printed };
}
