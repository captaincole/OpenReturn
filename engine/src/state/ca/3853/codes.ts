/*
 * FTB 3853 Part III: the coverage and exemption codes of one person, month by
 * month (lines-1-12-2::b01–b03). The engine settles each month in this order:
 * coverage (Z); an exemption the person states; a month before or of a birth
 * or adoption/placement in 2025 (I); a month not alive the full month due to a
 * 2025 death (J); coverage considered unaffordable from a stated offer (A);
 * the first short coverage gap (C); otherwise no coverage and no exemption (X).
 */

import type {
  CaAffordabilityTest,
  CaHealthCoverageFactValue,
  CaStatedExemption,
} from "../../../facts/index.js";
import { MONTHS_IN_YEAR } from "./lines.js";

const TAX_YEAR = 2025;
export const COVERED = "Z";
export const NO_COVERAGE = "X";
const BORN_OR_ADOPTED = "I";
const DIED = "J";
const UNAFFORDABLE = "A";
const SHORT_GAP = "C";
/* Code B is for the whole year: "enter code 'B' in Part III, column (a)" (example-2-2::b02). */
const WHOLE_YEAR_CODES: ReadonlySet<string> = new Set(["B"]);
/* Marketplace-granted exemptions require at least one ECN (or "pending") in Part I (example::b03). */
const MARKETPLACE_ECN_CODES: ReadonlySet<string> = new Set(["K", "L", "M"]);
/* Two fields a month, one code each (lines-1-12-2::b01). */
const CODES_PER_MONTH = 2;
/* A gap of 3 continuous months or less (federal-poverty-line::b01). */
export const SHORT_GAP_MONTHS = 3;

const MONTH_NUMBERS = Array.from({ length: MONTHS_IN_YEAR }, (_, index) => index + 1);
const daysInMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

export interface CodeInputs {
  coveredMonths: readonly number[];
  exemptions: readonly CaStatedExemption[];
  /* The birth month when the person was born in 2025. */
  birthMonth?: number;
  /* The month in 2025 the child was adopted or placed for adoption/foster care. */
  placedMonth?: number;
  /* The month and day in 2025 the person died, when the death was in 2025. */
  deathDate?: { month: number; day: number };
  uncoveredMonthsBefore2025?: number;
}

/*
 * The affordability test that governs the month (lines-1-12-2::b05;
 * 26 CFR § 1.5000A-3(e)(3)(i)(A)): employer coverage takes priority over
 * Marketplace coverage whenever both cover the month.
 */
export const testFor = (tests: readonly CaAffordabilityTest[], month: number) =>
  tests.find((test) => test.kind === "employer" && test.months.includes(month)) ??
  tests.find((test) => test.months.includes(month));

/*
 * True when the member claims a Marketplace-granted exemption (K, L, or M) on
 * a non-empty month set without any non-empty ECN (or "pending") on record
 * (example::b03; 26 CFR § 1.5000A-3(a), (h)).
 */
export function missingRequiredEcn(coverage: CaHealthCoverageFactValue | undefined): boolean {
  if (coverage === undefined) return false;
  const claimsMarketplace = (coverage.exemptions ?? []).some(
    ({ code, months }) => MARKETPLACE_ECN_CODES.has(code) && months.length > 0,
  );
  if (!claimsMarketplace) return false;
  return !(coverage.ecns ?? []).some((value) => value.trim() !== "");
}

/*
 * Months not alive the full month due to a 2025 death (part-iii::b02,
 * example-3-2::b02, and 26 CFR § 1.5000A-1(a)): every month after the death
 * month, plus the death month when the death occurred before its last day.
 * Note: the summary chart (coverage-exemption-granted-by::b03) says "months
 * after the month" of death, whereas the Definitions, Part III instructions,
 * and 26 CFR § 1.5000A-1(a) also exclude the partial month of death.
 */
function exemptByDeath(
  deathDate: { month: number; day: number } | undefined,
  month: number,
): boolean {
  if (deathDate === undefined) return false;
  return (
    month > deathDate.month ||
    (month === deathDate.month && deathDate.day < daysInMonth(TAX_YEAR, deathDate.month))
  );
}

/* The stated codes for a month, in the order stated, two at most. */
function statedCodes(exemptions: readonly CaStatedExemption[], month: number): string[] {
  const codes = exemptions
    .filter(({ code, months }) => WHOLE_YEAR_CODES.has(code) || months.includes(month))
    .map(({ code }) => code);
  return [...new Set(codes)].slice(0, CODES_PER_MONTH);
}

/* The codes before the short gap: each month's codes, or [] while the month is open. */
function settledCodes(inputs: CodeInputs, unaffordable: readonly boolean[]): string[][] {
  return MONTH_NUMBERS.map((month) => {
    if (inputs.coveredMonths.includes(month)) return [COVERED];
    const stated = statedCodes(inputs.exemptions, month);
    if (stated.length > 0) return stated;
    if (
      (inputs.birthMonth !== undefined && month <= inputs.birthMonth) ||
      (inputs.placedMonth !== undefined && month <= inputs.placedMonth)
    ) {
      return [BORN_OR_ADOPTED];
    }
    if (exemptByDeath(inputs.deathDate, month)) return [DIED];
    return unaffordable[month - 1] ? [UNAFFORDABLE] : [];
  });
}

/* Runs of open months: [first month index, length], January first. */
function openRuns(open: readonly boolean[]): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  open.forEach((isOpen, index) => {
    if (!isOpen) return;
    const last = runs[runs.length - 1];
    if (last !== undefined && last[0] + last[1] === index) last[1] += 1;
    else runs.push([index, 1]);
  });
  return runs;
}

/*
 * The short coverage gap (federal-poverty-line::b01, example-1-4::b01,
 * example-2-4::b01, example-1-5::b01, example-2-5::b01): the months of the
 * first gap of 3 continuous months or less. A gap that starts in January
 * counts the months without coverage at the end of 2024. Returns the month
 * indexes (0 is January); undefined while a gap from January waits for
 * the 2024 months.
 */
export function shortGapMonthIndexes(
  open: readonly boolean[],
  uncoveredMonthsBefore2025: number | undefined,
): number[] | undefined {
  for (const [start, length] of openRuns(open)) {
    const fromJanuary = start === 0;
    if (fromJanuary && length <= SHORT_GAP_MONTHS && uncoveredMonthsBefore2025 === undefined) {
      return undefined;
    }
    const total = fromJanuary ? length + (uncoveredMonthsBefore2025 ?? 0) : length;
    if (total <= SHORT_GAP_MONTHS) return Array.from({ length }, (_, offset) => start + offset);
  }
  return [];
}

/*
 * Whether the stated answers leave a gap from January short enough that the
 * 2024 months decide it, or an affordability test covering month 2, 3, or 4
 * (distinct from month 1's winning test) could trim an open January run to
 * 3 months or less once code A applies.
 */
export function needsMonthsBefore2025(
  inputs: CodeInputs,
  affordabilityTests: readonly CaAffordabilityTest[] = [],
): boolean {
  const open = settledCodes(inputs, []).map((codes) => codes.length === 0);
  const firstRun = openRuns(open)[0];
  if (firstRun === undefined || firstRun[0] !== 0) return false;
  if (firstRun[1] <= SHORT_GAP_MONTHS) return true;
  if (affordabilityTests.length === 0) return false;
  const januaryTest = testFor(affordabilityTests, 1);
  for (let month = 2; month <= SHORT_GAP_MONTHS + 1; month++) {
    const test = testFor(affordabilityTests, month);
    if (test !== undefined && test !== januaryTest) return true;
  }
  return false;
}

/*
 * The codes for each month, January first; undefined while the 2024 months
 * wait. `unaffordable` marks the months code A applies (index 0 is January).
 */
export function monthCodes(
  inputs: CodeInputs,
  unaffordable: readonly boolean[],
): string[][] | undefined {
  const settled = settledCodes(inputs, unaffordable);
  const gap = shortGapMonthIndexes(
    settled.map((codes) => codes.length === 0),
    inputs.uncoveredMonthsBefore2025,
  );
  if (gap === undefined) return undefined;
  return settled.map((codes, index) => {
    if (codes.length > 0) return codes;
    return gap.includes(index) ? [SHORT_GAP] : [NO_COVERAGE];
  });
}

/*
 * Column (a): the code when one code applies to the whole year ("enter the
 * coverage or exemption code in column (a) and leave columns (b) through (m)
 * blank", lines-1-12-2::b01); undefined otherwise.
 */
export function fullYearCode(codes: readonly string[][]): string | undefined {
  const [first] = codes;
  const same = codes.every((month) => month.length === 1 && month[0] === first[0]);
  return first.length === 1 && same ? first[0] : undefined;
}

/* The months (index 0 is January) that hold an X. */
export function xMonths(codes: readonly string[][]): boolean[] {
  return codes.map((month) => month.includes(NO_COVERAGE));
}
