/*
 * The Schedules Q of a return: one for each Schedule Q the filer states for a
 * corporation whose Form 5471 completes it, then the "TOTAL" Schedule Q the
 * engine adds when the corporation has more than one separate category of
 * income (irs-5471-inst-2025::sec::codes-for-categories-of-income::b01).
 *
 * Who completes it: the chart "Filing Requirements for Categories of Filers"
 * checks Separate Schedule Q for Categories 4, 5a and 5b (instructions page 8,
 * irs-5471-inst-2025::sec::schedule-a::b01). A dormant corporation's summary
 * filing completes page 1 of Form 5471 only (::dormant-foreign-corporations::b01).
 */

import {
  getForeignCorporationScheduleQFacts,
  makeForeignCorporationScheduleQFactKey,
  type ForeignCorporationFilerCategory,
  type ScheduleQCategoryCode,
  type ScheduleQPassiveGroupingCode,
  type ScheduleQStated,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { computeScheduleQ, mergeCells, statedCells, type ScheduleQComputed } from "./lines.js";

export const SCHEDULE_Q_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["4", "5a", "5b"];

/* Line A of the Schedule Q the engine adds. */
export const TOTAL_CATEGORY_CODE = "TOTAL";

/* Lines A to E of one Schedule Q. */
export interface ScheduleQHeader {
  categoryCode: ScheduleQCategoryCode | typeof TOTAL_CATEGORY_CODE;
  passiveGroupingCode?: ScheduleQPassiveGroupingCode;
  sanctionedCountryCode?: string;
  usSource: boolean;
  foreignSource: boolean;
  oilAndGasIncome: boolean;
}

export interface ScheduleQCopy {
  /* The corporation's Form 5471: the header's names and numbers come from it. */
  corporation: Form5471Copy;
  factKey: string;
  /* Absent while the corporation's Schedule Q fact is missing: the copy prints the header names only. */
  header?: ScheduleQHeader;
  schedule?: ScheduleQComputed;
  /* An answer this copy still needs (the fact, line B or line C): the fact key is a missing input. */
  waits: boolean;
}

export interface Form5471ScheduleQTotals {
  copies: ScheduleQCopy[];
}

export const requiresScheduleQ = (copy: Form5471Copy) =>
  copy.fact.dormantSummaryFiling !== true &&
  copy.fact.categories.some((category) => SCHEDULE_Q_CATEGORIES.includes(category));

/*
 * Line B: "If category code “PAS” is entered on line A, a separate Schedule Q
 * must be completed for each applicable grouping" (::codes-for-categories-of-income::b01);
 * line C: "If code 901j is entered on line A, enter the country code for the
 * sanctioned country" (::codes-for-passive-groups::b03).
 */
export function statedHeaderWaits(stated: ScheduleQStated): boolean {
  if (stated.categoryCode === "PAS") return stated.passiveGroupingCode === undefined;
  if (stated.categoryCode === "901j") return !stated.sanctionedCountryCode;
  return false;
}

function statedHeader(stated: ScheduleQStated): ScheduleQHeader {
  return {
    categoryCode: stated.categoryCode,
    passiveGroupingCode: stated.categoryCode === "PAS" ? stated.passiveGroupingCode : undefined,
    sanctionedCountryCode:
      stated.categoryCode === "901j" ? stated.sanctionedCountryCode : undefined,
    usSource: stated.source === "us",
    foreignSource: stated.source === "foreign",
    oilAndGasIncome: stated.oilAndGasIncome === true,
  };
}

/*
 * Line D on the TOTAL Schedule Q: "if a taxpayer has entered code “TOTAL” on
 * line A and the total reported on that Schedule Q includes both foreign
 * source income and U.S. source income, the taxpayer may check both boxes"
 * (::codes-for-passive-groups::b03). Line E is checked only when every
 * Schedule Q it adds is for FOGEI or FORI (QUESTIONS.md). Lines B and C name
 * one category's grouping and country, so they stay blank.
 */
function totalHeader(stated: readonly ScheduleQStated[]): ScheduleQHeader {
  return {
    categoryCode: TOTAL_CATEGORY_CODE,
    usSource: stated.some((each) => each.source === "us"),
    foreignSource: stated.some((each) => each.source === "foreign"),
    oilAndGasIncome: stated.every((each) => each.oilAndGasIncome === true),
  };
}

const categoryCount = (stated: readonly ScheduleQStated[]) =>
  new Set(stated.map((each) => each.categoryCode)).size;

/* Every Schedule Q of one corporation: the stated ones, then TOTAL with two or more categories. */
function corporationCopies(
  corporation: Form5471Copy,
  stated: readonly ScheduleQStated[] | undefined,
): ScheduleQCopy[] {
  const factKey = makeForeignCorporationScheduleQFactKey(corporation.slug);
  if (stated === undefined || stated.length === 0) return [{ corporation, factKey, waits: true }];
  const each = stated.map((schedule) => ({
    corporation,
    factKey,
    header: statedHeader(schedule),
    schedule: computeScheduleQ(statedCells(schedule)),
    waits: statedHeaderWaits(schedule),
  }));
  if (categoryCount(stated) < 2) return each;
  const total = {
    corporation,
    factKey,
    header: totalHeader(stated),
    schedule: computeScheduleQ(mergeCells(stated.map(statedCells))),
    waits: false,
  };
  return [...each, total];
}

/* The corporations whose Form 5471 completes Schedule Q, each with its stated schedules (undefined: no fact). */
function corporationsWithScheduleQ(inputs: ResolverInputs) {
  const facts = getForeignCorporationScheduleQFacts(inputs.facts);
  const corporations = (form5471Totals(inputs)?.copies ?? []).filter(requiresScheduleQ);
  return corporations.map((corporation) => ({
    corporation,
    stated: facts.find((fact) => fact.slug === corporation.slug)?.value.schedules,
  }));
}

/* Every Schedule Q copy of the return; undefined when no corporation completes one. */
export function form5471ScheduleQTotals(
  inputs: ResolverInputs,
): Form5471ScheduleQTotals | undefined {
  const corporations = corporationsWithScheduleQ(inputs);
  if (corporations.length === 0) return undefined;
  return {
    copies: corporations.flatMap(({ corporation, stated }) =>
      corporationCopies(corporation, stated),
    ),
  };
}

/*
 * The corporation's income groups across all its Schedules Q, for the forms
 * that will read them (QUESTIONS.md, "Links to join"): every stated Schedule Q
 * added line by line and column by column, the same sum as the TOTAL Schedule
 * Q, also when only one category (but two sources, say) prints no TOTAL.
 * Amounts in functional currency, except column (xii) in U.S. dollars.
 */
export interface ScheduleQGroupTotals {
  corporationKey: string;
  slug: string;
  groups: ScheduleQComputed;
}

export function form5471ScheduleQGroupTotals(inputs: ResolverInputs): ScheduleQGroupTotals[] {
  return corporationsWithScheduleQ(inputs).flatMap(({ corporation, stated }) =>
    stated === undefined || stated.length === 0
      ? []
      : [
          {
            corporationKey: corporation.key,
            slug: corporation.slug,
            groups: computeScheduleQ(mergeCells(stated.map(statedCells))),
          },
        ],
  );
}
