/*
 * One Schedule I-1 for each Form 5471 copy whose filer categories complete
 * it. The chart "Filing Requirements for Categories of Filers" marks
 * "Separate Schedule I-1" for Categories 4, 5a, 5b and 5c (instructions
 * page 8, irs-5471-inst-2025::sec::schedule-a::b01); a dormant corporation's
 * summary filing completes page 1 of Form 5471 only
 * (::dormant-foreign-corporations::b01).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  getForeignCorporationScheduleEFacts,
  getForeignCorporationTestedIncomeFacts,
  makeForeignCorporationPartFactKey,
  type ForeignCorporationFactValue,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationScheduleEValue,
  type ForeignCorporationTestedIncomeValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { Form5471Copy, Form5471Totals } from "../5471/corporations.js";
import { conversionFor, type Conversion } from "./conversion.js";
import {
  hasTestedIncome,
  scheduleI1Dollars,
  scheduleI1Lines,
  type ScheduleI1DollarLines,
  type ScheduleI1Lines,
} from "./lines.js";

export const SCHEDULE_I_1_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "4",
  "5a",
  "5b",
  "5c",
];

/* One corporation's Schedule I-1: its answers, its lines and their U.S. dollars. */
export interface TestedIncomeFigures {
  /* The part fact: foreign_corporation.<slug>.schedule_i_1. */
  key: string;
  answers?: ForeignCorporationTestedIncomeValue;
  lines?: ScheduleI1Lines;
  conversion: Conversion;
  /* Undefined with no answers, or when the rate is a gap. */
  dollars?: ScheduleI1DollarLines;
  /* Set when line 7 tested foreign income taxes are subject to an IRC section 986(a) spot-rate exception (5471-schedule-i-1-F4). */
  line7Gap?: string;
}

const LINE_7_SPOT_RATE_GAP =
  "Schedule I-1 line 7 tested foreign income taxes include a tax subject to an IRC section 986(a)(1)(B)-(D) or (a)(2)(A) spot-rate translation rule (paid before the year, paid >2 years after, cash basis, inflationary currency, or section 986(a)(1)(D) election on nonfunctional currency tax); the engine cannot translate line 7 at the CFC yearly average rate (irs-5471-inst-2025::sec::line-7-2::b01).";

function scheduleEHasTestedSpotRateException(
  scheduleE: ForeignCorporationScheduleEValue | undefined,
  functionalCurrency: string,
): boolean {
  if (scheduleE === undefined) return false;
  return scheduleE.categories.some((category) =>
    (category.directTaxes ?? []).some((row) => {
      if (row.group !== "tested" || roundDollars(row.taxInLocalCurrency) === 0) return false;
      if (row.rateException !== undefined) return true;
      return (
        scheduleE.exchangeRateElection === true &&
        row.localCurrency !== functionalCurrency &&
        (scheduleE.exchangeRateElectionScope !== "dollar_qbu_only" ||
          row.attributableToDollarQbu === true)
      );
    }),
  );
}

export interface ScheduleI1Copy extends TestedIncomeFigures {
  corporation: Form5471Copy;
}

/* Whether the Form 5471 copy's categories complete Schedule I-1. */
export function requiresScheduleI1(fact: ForeignCorporationFactValue): boolean {
  if (fact.dormantSummaryFiling === true) return false;
  return (fact.categories ?? []).some((category) => SCHEDULE_I_1_CATEGORIES.includes(category));
}

/* One corporation's figures from its part fact, if any. */
export function testedIncomeFigures(
  inputs: ResolverInputs,
  slug: string,
  corporation: ForeignCorporationFactValue,
): TestedIncomeFigures {
  const key = makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_TESTED_INCOME_PART);
  const answers = getForeignCorporationTestedIncomeFacts(inputs.facts).find(
    (fact) => fact.key === key,
  )?.value;
  const conversion = conversionFor(corporation);
  if (answers === undefined) return { key, conversion };
  const lines = scheduleI1Lines(answers);
  const dollars = conversion.ok ? scheduleI1Dollars(lines, conversion.rate) : undefined;
  const scheduleE = getForeignCorporationScheduleEFacts(inputs.facts).find(
    (fact) => fact.slug === slug,
  )?.value;
  const line7Gap =
    hasTestedIncome(lines.line6) &&
    (answers.testedTaxesSpotRateException === true ||
      scheduleEHasTestedSpotRateException(scheduleE, corporation.functionalCurrency))
      ? LINE_7_SPOT_RATE_GAP
      : undefined;
  return { key, answers, lines, conversion, dollars, line7Gap };
}

/*
 * The copies that print: each Form 5471 copy that requires Schedule I-1. When
 * the explicit decision files the schedule and no copy requires it, every
 * Form 5471 copy gets one (the decision still wins).
 */
export function scheduleI1Copies(
  inputs: ResolverInputs,
  totals: Form5471Totals | undefined,
  decidedToFile: boolean,
): ScheduleI1Copy[] {
  const all = totals?.copies ?? [];
  const required = all.filter((copy) => requiresScheduleI1(copy.fact));
  const printed = required.length === 0 && decidedToFile ? all : required;
  return printed.map((corporation) => ({
    ...testedIncomeFigures(inputs, corporation.slug, corporation.fact),
    corporation,
  }));
}
