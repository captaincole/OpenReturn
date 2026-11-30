/*
 * The printed Schedules E of the return. One set for each Form 5471 copy
 * whose categories complete separate Schedule E (the chart, instructions
 * page 8, irs-5471-inst-2025::sec::schedule-a::b01): one Schedule E for each
 * separate category of income, and a TOTAL schedule when there is more than
 * one (::instructions-for-separate-schedules::b02, ::b04).
 */

import {
  getForeignCorporationScheduleEFacts,
  makeForeignCorporationPartFactKey,
  SCHEDULE_E_PART,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationScheduleEValue,
  type ScheduleECategory,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { categoryFigures, TOTAL_CODE, totalFigures, type ScheduleEFigures } from "./figures.js";
import type { CorporationTerms } from "./lines.js";

/*
 * The chart: "Separate Schedule E" is checked for Categories 1a, 1b, 1c, 4,
 * 5a, 5b and 5c, and "Schedule E-1 (included with separate Schedule E)" for
 * 1a, 1b, 4, 5a and 5b. Note 2: a related constructive U.S. shareholder
 * (1c, 5c) "only need to complete Schedule E (they can leave Schedule E-1
 * blank)". Note 1: an unrelated section 958(a) U.S. shareholder (1b, 5b) files
 * them "only if the filer claims deemed paid foreign income taxes ... under
 * section 960"; an individual claims none without a section 962 election,
 * which the engine does not take (federal/5471 QUESTIONS.md, proposal 2), so
 * 1b and 5b are left out (QUESTIONS.md, "Should we do this now", item 1).
 */
export const SCHEDULE_E_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "1a",
  "1c",
  "4",
  "5a",
  "5c",
];
export const SCHEDULE_E1_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["1a", "4", "5a"];

export interface ScheduleECopy {
  corporation: Form5471Copy;
  /* foreign_corporation.<slug>.schedule_e */
  partKey: string;
  /* Undefined while the fact is missing: the header prints, the lines stay blank. */
  answers?: ForeignCorporationScheduleEValue;
  /* Lines a to c. */
  heading?: Pick<ScheduleECategory, "code" | "sanctionedCountry" | "treatyCountry">;
  figures?: ScheduleEFigures;
  completesE1: boolean;
}

export interface Form5471ScheduleETotals {
  copies: ScheduleECopy[];
  /* The part keys of the corporations whose Schedule E still waits for an answer. */
  waiting: string[];
}

const hasAny = (
  categories: readonly ForeignCorporationFilerCategory[],
  wanted: readonly ForeignCorporationFilerCategory[],
) => categories.some((category) => wanted.includes(category));

/* A dormant corporation's summary filing is page 1 of Form 5471 only (::dormant-foreign-corporations::b01). */
const filesScheduleE = (copy: Form5471Copy) =>
  copy.fact.dormantSummaryFiling !== true && hasAny(copy.fact.categories, SCHEDULE_E_CATEGORIES);

function termsOf(copy: Form5471Copy, answers: ForeignCorporationScheduleEValue): CorporationTerms {
  return {
    functionalCurrency: copy.fact.functionalCurrency,
    period: { beginning: copy.fact.periodBeginning, ending: copy.fact.periodEnding },
    exchangeRateElection: answers.exchangeRateElection === true,
  };
}

/* The copies of one corporation, and whether an answer is still missing. */
function corporationCopies(
  corporation: Form5471Copy,
  answers: ForeignCorporationScheduleEValue | undefined,
): { copies: ScheduleECopy[]; waits: boolean } {
  const partKey = makeForeignCorporationPartFactKey(corporation.slug, SCHEDULE_E_PART);
  const completesE1 = hasAny(corporation.fact.categories, SCHEDULE_E1_CATEGORIES);
  const base = { corporation, partKey, answers, completesE1 };
  const categories = answers?.categories ?? [];
  if (answers === undefined || categories.length === 0) return { copies: [base], waits: true };
  const terms = termsOf(corporation, answers);
  const copies: ScheduleECopy[] = categories.map((category) => ({
    ...base,
    heading: category,
    figures: categoryFigures(category, terms),
  }));
  if (copies.length > 1) {
    const figures = totalFigures(copies.map((copy) => copy.figures as ScheduleEFigures));
    copies.push({ ...base, heading: { code: TOTAL_CODE }, figures });
  }
  const unanswered = answers.exchangeRateElection === undefined;
  return { copies, waits: unanswered || copies.some((copy) => copy.figures?.waits === true) };
}

/* Every printed Schedule E, or undefined with no foreign corporation fact. */
export function scheduleETotals(inputs: ResolverInputs): Form5471ScheduleETotals | undefined {
  const corporations = form5471Totals(inputs);
  if (corporations === undefined) return undefined;
  const answers = new Map(
    getForeignCorporationScheduleEFacts(inputs.facts).map((fact) => [fact.slug, fact.value]),
  );
  const copies: ScheduleECopy[] = [];
  const waiting: string[] = [];
  for (const corporation of corporations.copies.filter(filesScheduleE)) {
    const result = corporationCopies(corporation, answers.get(corporation.slug));
    copies.push(...result.copies);
    if (result.waits) waiting.push(result.copies[0]!.partKey);
  }
  return { copies, waiting };
}
