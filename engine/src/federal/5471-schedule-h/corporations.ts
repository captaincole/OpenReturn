/*
 * One separate Schedule H for each Form 5471 copy whose categories complete
 * it: Categories 4 and 5a (the chart "Filing Requirements for Categories of
 * Filers", irs-5471-inst-2025::sec::schedule-a::b01; "Category 5b filers are
 * not required to file Schedule H for foreign-controlled CFCs",
 * ::schedule-h::b01). A dormant corporation's summary filing completes page 1
 * of Form 5471 only (::dormant-foreign-corporations::b01). Each copy reads its
 * corporation from Form 5471 (federal/5471/corporations.ts) and its answers
 * from the foreign_corporation.<slug>.schedule_h fact.
 */

import {
  getForeignCorporationEarningsAndProfitsFacts,
  makeForeignCorporationScheduleHFactKey,
  type ForeignCorporationAmount,
  type ForeignCorporationEarningsAndProfitsValue,
  type ForeignCorporationFactValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, usesUsDollar, type Form5471Copy } from "../5471/corporations.js";
import {
  incomeStatementTotals,
  type IncomeStatementColumn,
  type IncomeStatementEntry,
} from "../5471/lines.js";
import { averageRate, NO_TRANSLATION_RATE, type AverageRate } from "./averageRate.js";
import { scheduleHLines, type ScheduleHLines } from "./lines.js";

/* The categories that complete separate Schedule H (the chart, instructions page 8). */
export const SCHEDULE_H_CATEGORIES: readonly string[] = ["4", "5a"];

export interface ScheduleHCopy {
  /* The corporation's Form 5471 copy: its fact, slug and filer. */
  form5471: Form5471Copy;
  /* foreign_corporation.<slug>.schedule_h. */
  partKey: string;
  answers?: ForeignCorporationEarningsAndProfitsValue;
  /* Lines 1 to 5c(iii); undefined while an answer is missing. */
  lines?: ScheduleHLines;
  /* Line 5e; undefined while the answers are missing. */
  rate?: AverageRate;
  /* The fact keys the copy waits for: the form's missingInputs. */
  waitingFor: string[];
}

const completesScheduleH = (copy: Form5471Copy) =>
  copy.fact.dormantSummaryFiling !== true &&
  copy.fact.categories.some((category) => SCHEDULE_H_CATEGORIES.includes(category));

/* "If the foreign corporation uses DASTM, enter on line 1 the dollar GAAP income or (loss) from line 22 of Schedule C" (::schedule-h::b02, b03). */
const usesDastm = (answers: ForeignCorporationEarningsAndProfitsValue) =>
  answers.usesDastm === true;

/* Schedule C line 22 in the column line 1 reads; undefined while a stated Schedule C line lacks that column. */
function scheduleCLine22(
  fact: ForeignCorporationFactValue,
  inDollars: boolean,
): number | undefined {
  const statement = fact.incomeStatement;
  if (statement === undefined) return undefined;
  const pick = (amount: ForeignCorporationAmount) =>
    inDollars ? amount.usDollars : amount.functionalCurrency;
  const entries = Object.entries(statement) as Array<
    [IncomeStatementEntry, ForeignCorporationAmount]
  >;
  if (entries.some(([, amount]) => pick(amount) === undefined)) return undefined;
  const column = Object.fromEntries(
    entries.map(([line, amount]) => [line, roundDollars(pick(amount))]),
  ) as IncomeStatementColumn;
  return incomeStatementTotals(column).line22;
}

/*
 * Line 1. With DASTM: Schedule C line 22 in U.S. dollars. Books kept in a
 * foreign GAAP: the stated net income per the foreign books. Books kept in
 * U.S. GAAP: "enter on line 1 the functional currency GAAP income or (loss)
 * from line 22 of Schedule C" (::lines-2a-through-2i::b01), the U.S. dollars
 * column for a corporation whose functional currency is the dollar.
 */
function line1Of(
  fact: ForeignCorporationFactValue,
  answers: ForeignCorporationEarningsAndProfitsValue,
): number | undefined {
  if (usesDastm(answers)) return scheduleCLine22(fact, true);
  if (answers.netIncomePerForeignBooks !== undefined) return answers.netIncomePerForeignBooks;
  return scheduleCLine22(fact, usesUsDollar(fact));
}

/* Line 5e's rate: none to translate for a dollar or DASTM corporation, else the average of its tax year. */
function rateOf(
  fact: ForeignCorporationFactValue,
  answers: ForeignCorporationEarningsAndProfitsValue,
): AverageRate {
  if (usesUsDollar(fact) || usesDastm(answers)) {
    return { ok: true, rate: NO_TRANSLATION_RATE, businessDays: 0 };
  }
  return averageRate(fact.functionalCurrency, fact.periodBeginning, fact.periodEnding);
}

function scheduleHCopyOf(
  form5471: Form5471Copy,
  answersBySlug: Map<string, ForeignCorporationEarningsAndProfitsValue>,
): ScheduleHCopy {
  const partKey = makeForeignCorporationScheduleHFactKey(form5471.slug);
  const answers = answersBySlug.get(form5471.slug);
  if (answers === undefined) return { form5471, partKey, waitingFor: [partKey] };
  const rate = rateOf(form5471.fact, answers);
  const line1 = line1Of(form5471.fact, answers);
  // Line 1 waits for Schedule C on the corporation's own fact, or for the foreign books on this one.
  if (line1 === undefined) return { form5471, partKey, answers, rate, waitingFor: [form5471.key] };
  // Schedule G line 9b (section 367(d) E&P reduction) must be entered as a net subtraction on Schedule H line 2i (::question-9a::b01; 26 U.S.C. 367(d)(2)(B)).
  const section367dReduction =
    form5471.fact.otherInformation?.section367dIntangibles === true
      ? roundDollars(form5471.fact.otherInformation.section367dEarningsReduction)
      : undefined;
  const statedAdjustments = answers.adjustments ?? {};
  const other =
    section367dReduction !== undefined && section367dReduction !== 0
      ? sum(statedAdjustments.other) - section367dReduction
      : statedAdjustments.other;
  const lines = scheduleHLines({
    line1,
    adjustments: { ...statedAdjustments, other },
    dastmGainOrLoss: usesDastm(answers) ? answers.dastmGainOrLoss : undefined,
    passiveCategory: answers.passiveCategory,
    section901jCategory: answers.section901jCategory ?? [],
  });
  return { form5471, partKey, answers, rate, lines, waitingFor: [] };
}

/*
 * Every separate Schedule H of the return, in the order of the Forms 5471.
 * Schedule J Part I line 3 column (a) reads each copy's line 5c(i), 5c(ii)
 * and 5c(iii) (irs-5471-inst-2025::sec::line-3-4::b01; scheduleHCopyFor).
 */
export function form5471ScheduleHCopies(inputs: ResolverInputs): ScheduleHCopy[] {
  const copies = (form5471Totals(inputs)?.copies ?? []).filter(completesScheduleH);
  const answersBySlug = new Map(
    getForeignCorporationEarningsAndProfitsFacts(inputs.facts).map((fact) => [
      fact.slug,
      fact.value,
    ]),
  );
  return copies.map((copy) => scheduleHCopyOf(copy, answersBySlug));
}

/* Schedule H's own decision: an explicit no files no Schedule H, so Schedule J keeps its own line 3. */
const SCHEDULE_H_DECISION = "decisions.scope.must_file_5471_schedule_h";

/*
 * Schedule J's source for line 3 of one corporation (separate Schedule J's
 * copies.ts): its Schedule H when one files for it, else undefined. The
 * copy's lines are undefined while an answer is missing, and the reader waits.
 */
export function scheduleHCopyFor(inputs: ResolverInputs, slug: string): ScheduleHCopy | undefined {
  if (inputs.decisionByKey.get(SCHEDULE_H_DECISION) === false) return undefined;
  return form5471ScheduleHCopies(inputs).find((copy) => copy.form5471.slug === slug);
}
