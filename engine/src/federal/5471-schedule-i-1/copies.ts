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
  getForeignCorporationTestedIncomeFacts,
  makeForeignCorporationPartFactKey,
  type ForeignCorporationFactValue,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationTestedIncomeValue,
} from "../../facts/index.js";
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
import { corporationScheduleE, line7Translation } from "./paymentDateTaxes.js";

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
  /* Line 7 when a tested tax takes a payment-date rate: the gap that stops it (paymentDateTaxes.ts). */
  line7Gap?: string;
  /* Line 7 waits for these answers of the corporation's Schedule E (missing inputs). */
  line7WaitsFor?: string[];
  /* Line 7's Conversion Rate column when it is not the average rate. */
  line7Rate?: string;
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
  if (!conversion.ok) return { key, answers, lines, conversion };
  const dollars = scheduleI1Dollars(lines, conversion.rate);
  if (conversion.rate === undefined || !hasTestedIncome(lines.line6)) {
    return { key, answers, lines, conversion, dollars };
  }
  const scheduleE = corporationScheduleE(inputs, slug, corporation);
  const figures = { key, answers, lines, conversion, dollars };
  if (scheduleE !== undefined && scheduleE.waitingOn.length > 0) {
    return { ...figures, line7WaitsFor: scheduleE.waitingOn };
  }
  const line7 = line7Translation(
    lines.line7,
    conversion.rate,
    corporation,
    scheduleE?.answers,
    answers.testedTaxesSpotRateException === true,
  );
  if (line7 === undefined) return figures;
  if (line7.ok) {
    return { ...figures, dollars: { ...dollars, line7: line7.dollars }, line7Rate: line7.printed };
  }
  if ("gap" in line7) return { ...figures, line7Gap: line7.gap };
  return { ...figures, line7WaitsFor: scheduleE === undefined ? [] : [scheduleE.key] };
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
