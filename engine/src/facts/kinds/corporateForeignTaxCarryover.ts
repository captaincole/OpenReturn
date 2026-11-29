/*
 * Schedule K (Form 1118), the foreign tax carryover of one separate category,
 * as the filer's own answers. "Schedule K (Form 1118) is used to reconcile the
 * corporation's prior year foreign tax carryover with its current year foreign
 * tax carryover" (irs-1118-schk-inst-2025::sec::general-instructions::b01).
 *
 * One fact for each category, a part of that category's Form 1118 fact
 * (corporateForeignTaxCredit.ts): corporate_ftc.category.<slug>.schedule_k.
 * The amounts are the carryover history the filer keeps from its earlier
 * returns (the prior year's Schedule K, line 8, and the adjustments since);
 * no official document holds them. The current year's taxes and limitation
 * come from Form 1118 itself, never from this fact.
 */

type FactRow = { key: string; value: unknown; category: string };

/* One amount of one prior tax year: 1 is the first preceding tax year (column (xii)), 10 the 10th (column (i)). */
export interface Form1118ScheduleKYearAmount {
  precedingYear: number;
  amount: number;
}

/* One of lines 2c to 2g: "Be sure to enter a brief description of each applicable adjustment item" (irs-1118-schk-inst-2025::sec::line-2b::b02). */
export interface Form1118ScheduleKAdjustment {
  description: string;
  /* Positive adds to the carryover, negative takes from it. */
  amounts: Form1118ScheduleKYearAmount[];
}

export interface Form1118ScheduleKValue {
  /*
   * Line 1: "the amounts from the appropriate columns of line 8 of the prior
   * year Schedule K", one for each prior year that still has a carryover
   * (irs-1118-schk-inst-2025::sec::line-1::b01). Absent: none.
   */
  priorCarryovers?: Form1118ScheduleKYearAmount[];
  /*
   * Line 2a, column (xii): the estimated carryback the prior year's Schedule K
   * entered on line 7, less the actual carryback; positive when the estimate
   * was larger (irs-1118-schk-inst-2025::sec::line-2a::b01, ::b02). Absent: none.
   */
  carrybackAdjustment?: number;
  /* Line 2b: section 905(c) redeterminations, by prior year, positive or negative (::line-2b::b01). Absent: none. */
  redeterminations?: Form1118ScheduleKYearAmount[];
  /* Lines 2c to 2g: reorganizations, domestic audit adjustments and others (::line-2b::b02). Absent: none. */
  otherAdjustments?: Form1118ScheduleKAdjustment[];
  /*
   * Line 7: the first preceding tax year's excess limitation that is still
   * unused, the most a carryback can take. "In order to carry back amounts to
   * the first preceding tax year, that first preceding tax year must be an
   * excess limitation year" (irs-1118-schk-inst-2025::sec::line-7::b01).
   * Absent: none, so nothing is carried back.
   */
  priorYearExcessLimitation?: number;
}

export interface Form1118ScheduleKFact {
  key: string;
  /* The Form 1118 category fact this schedule belongs to: corporate_ftc.category.<slug>. */
  categoryKey: string;
  value: Form1118ScheduleKValue;
}

const CATEGORY = "foreign";
const CATEGORY_PREFIX = "corporate_ftc.category.";
const SCHEDULE_K_PART = "schedule_k";

export function makeForm1118ScheduleKFactKey(slug: string): string {
  return `${CATEGORY_PREFIX}${slug}.${SCHEDULE_K_PART}`;
}

export function isForm1118ScheduleKFactKey(key: string): boolean {
  const parts = key.split(".");
  return (
    parts.length === 4 &&
    key.startsWith(CATEGORY_PREFIX) &&
    parts[2] !== "" &&
    parts[3] === SCHEDULE_K_PART
  );
}

/* corporate_ftc.category.<slug> → corporate_ftc.category.<slug>.schedule_k. */
export function scheduleKFactKeyOfCategory(categoryKey: string): string {
  return `${categoryKey}.${SCHEDULE_K_PART}`;
}

/* corporate_ftc.category.<slug>.schedule_k → corporate_ftc.category.<slug>. */
export function categoryKeyOfScheduleK(key: string): string {
  return key.slice(0, key.length - SCHEDULE_K_PART.length - 1);
}

/* Every Schedule K fact, in the order its key was first recorded; a key recorded again takes the later value. */
export function getForm1118ScheduleKFacts(facts: ReadonlyArray<FactRow>): Form1118ScheduleKFact[] {
  const latest = new Map<string, Form1118ScheduleKValue>();
  facts
    .filter((row) => row.category === CATEGORY && isForm1118ScheduleKFactKey(row.key))
    .forEach((row) => latest.set(row.key, row.value as Form1118ScheduleKValue));
  return [...latest].map(([key, value]) => ({
    key,
    categoryKey: categoryKeyOfScheduleK(key),
    value,
  }));
}
