/*
 * The copies of Schedule J. A Form 5471 copy whose filer categories complete
 * Schedule J (the chart "Filing Requirements for Categories of Filers": 1a, 4
 * and 5a, irs-5471-inst-2025::sec::schedule-a::b01) prints one Schedule J for
 * each separate category of income, and a TOTAL one when it has more than one
 * (irs-5471-inst-2025::sec::schedule-j::b01, ::schedule-j::b03). A required
 * Schedule J with no answers prints its header, leaves its lines blank, and
 * lists its fact key as a missing input. Line 3 and line 9 column (f) read
 * separate Schedules H and R when they file for the corporation (sources.ts).
 */

import {
  getForeignCorporationScheduleJFacts,
  makeForeignCorporationScheduleJFactKey,
  SCHEDULE_J_CATEGORY_CODES,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationScheduleJValue,
  type ScheduleJCategory,
  type ScheduleJCategoryCode,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import {
  categoryEntries,
  line14ColumnFWithScheduleR,
  line9ColumnFWithScheduleR,
  partIGrid,
  partIILines,
  totalEntries,
  withLine3FromScheduleH,
  type EntryGrid,
  type PartIGrid,
  type PartIILines,
} from "./lines.js";
import { line3FromScheduleH, scheduleJSourcesFor, type ScheduleJSources } from "./sources.js";

/* The categories of filer that complete separate Schedule J (the chart, page 8). */
export const SCHEDULE_J_FILER_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "1a",
  "4",
  "5a",
];

/* Line a of the Schedule J that adds the others (::schedule-j::b03). */
export const TOTAL_CODE = "TOTAL";

/* Line b: "If code 901j is entered on line a, enter on line b the country code" (::schedule-j::b02). */
export const SANCTIONED_COUNTRY_CATEGORY: ScheduleJCategoryCode = "901j";

export interface ScheduleJCopy {
  /* The corporation's Form 5471: the header and the filer come from it. */
  form5471: Form5471Copy;
  /* foreign_corporation.<slug>.schedule_j */
  partKey: string;
  /* Line a; undefined while the answers are missing. */
  code: string | undefined;
  sanctionedCountryCode?: string;
  missingShareholderInformation: boolean;
  /* Part I; undefined while the answers are missing. */
  partI?: PartIGrid;
  /* Part II; undefined when the category states none, and on the TOTAL copy. */
  partII?: PartIILines;
}

export interface Form5471ScheduleJTotals {
  copies: ScheduleJCopy[];
  /* The fact keys of the copies that still wait for an answer. */
  waiting: string[];
}

/* A dormant corporation's summary filing is page 1 of Form 5471 only (::dormant-foreign-corporations::b01). */
export function requiresScheduleJ(copy: Form5471Copy): boolean {
  if (copy.fact.dormantSummaryFiling === true) return false;
  return copy.fact.categories.some((category) => SCHEDULE_J_FILER_CATEGORIES.includes(category));
}

export const isScheduleJCode = (code: string): code is ScheduleJCategoryCode =>
  (SCHEDULE_J_CATEGORY_CODES as readonly string[]).includes(code);

/* A category's stated lines, with line 3 from separate Schedule H when it files (sources.ts). */
function entriesOf(
  category: ScheduleJCategory,
  categories: readonly ScheduleJCategory[],
  sources: ScheduleJSources,
): EntryGrid {
  const scheduleH = sources.scheduleH;
  const stated = categoryEntries(category);
  if (scheduleH === undefined) return stated;
  return withLine3FromScheduleH(stated, line3FromScheduleH(scheduleH, category, categories));
}

/* A category's own copy. */
function categoryCopy(
  form5471: Form5471Copy,
  partKey: string,
  answers: ForeignCorporationScheduleJValue,
  category: ScheduleJCategory,
  entries: EntryGrid,
): ScheduleJCopy {
  return {
    form5471,
    partKey,
    code: category.code,
    sanctionedCountryCode:
      category.code === SANCTIONED_COUNTRY_CATEGORY ? category.sanctionedCountryCode : undefined,
    missingShareholderInformation: answers.missingShareholderInformation === true,
    partI: partIGrid(entries),
    partII: category.recapture === undefined ? undefined : partIILines(category.recapture),
  };
}

/* The TOTAL copy, or the only one: line 9 column (f) must equal Schedule R's column (d) total, negative, and line 14 column (f) carries any gap or waiting state. */
function withScheduleRLine9(copy: ScheduleJCopy, sources: ScheduleJSources): ScheduleJCopy {
  const scheduleR = sources.scheduleR;
  if (scheduleR === undefined || copy.partI === undefined) return copy;
  const line9 = copy.partI["9"];
  const line14 = copy.partI["14"];
  const columnF = line9ColumnFWithScheduleR(line9.f, scheduleR.total);
  const line14F = line14ColumnFWithScheduleR(line14.f, columnF, scheduleR.total);
  return {
    ...copy,
    partI: {
      ...copy.partI,
      "9": { ...line9, f: columnF },
      "14": { ...line14, f: line14F },
    },
  };
}

/* The answer still missing: the whole fact, or the country code of a 901j category. */
function waitsForAnswer(answers: ForeignCorporationScheduleJValue | undefined): boolean {
  const categories = answers?.categories ?? [];
  if (categories.length === 0) return true;
  return categories.some(
    (category) => category.code === SANCTIONED_COUNTRY_CATEGORY && !category.sanctionedCountryCode,
  );
}

/* Every Schedule J of one corporation: one per category, then the TOTAL one when there are two or more. */
function copiesOf(
  form5471: Form5471Copy,
  answers: ForeignCorporationScheduleJValue | undefined,
  sources: ScheduleJSources,
): ScheduleJCopy[] {
  const partKey = makeForeignCorporationScheduleJFactKey(form5471.slug);
  const categories = answers?.categories ?? [];
  if (answers === undefined || categories.length === 0) {
    return [{ form5471, partKey, code: undefined, missingShareholderInformation: false }];
  }
  const entries = categories.map((category) => entriesOf(category, categories, sources));
  const own = categories.map((category, index) =>
    categoryCopy(form5471, partKey, answers, category, entries[index]!),
  );
  if (categories.length === 1) return own.map((copy) => withScheduleRLine9(copy, sources));
  const total: ScheduleJCopy = {
    form5471,
    partKey,
    code: TOTAL_CODE,
    missingShareholderInformation: answers.missingShareholderInformation === true,
    partI: partIGrid(totalEntries(entries)),
  };
  return [...own, withScheduleRLine9(total, sources)];
}

/* Every Schedule J from the facts, in the order of the Forms 5471. */
export function scheduleJTotals(inputs: ResolverInputs): Form5471ScheduleJTotals {
  const required = (form5471Totals(inputs)?.copies ?? []).filter(requiresScheduleJ);
  const answers = getForeignCorporationScheduleJFacts(inputs.facts);
  const answersOf = (copy: Form5471Copy) => answers.find((fact) => fact.slug === copy.slug)?.value;
  const copies = required.flatMap((copy) =>
    copiesOf(copy, answersOf(copy), scheduleJSourcesFor(inputs, copy.slug)),
  );
  const waiting = required
    .filter((copy) => waitsForAnswer(answersOf(copy)))
    .map((copy) => makeForeignCorporationScheduleJFactKey(copy.slug));
  return { copies, waiting };
}
