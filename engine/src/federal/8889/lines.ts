/*
 * Form 8889 arithmetic, one person's form. Pure functions on numbers; the
 * person's answers come from results.ts. Block ids are in irs-8889-inst-2025
 * unless named.
 */

import type { HsaCoverageType } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

export interface HsaLimits {
  selfOnly: number;
  family: number;
  additional: number;
}

/* 2025: $4,300 self-only, $8,550 family, $1,000 at 55 (::figuring-your-hsa-deduction::b01). */
export const LIMITS_2025: HsaLimits = { selfOnly: 4300, family: 8550, additional: 1000 };

/*
 * 2024, for line 18 (the 2024 contributions under the last-month rule): the
 * 2024 Form 8889 line 3, "$4,150 ($8,300 for family coverage)", and $1,000 at
 * 55. The 2024 form is not in the corpus (QUESTIONS.md 4).
 */
export const LIMITS_2024: HsaLimits = { selfOnly: 4150, family: 8300, additional: 1000 };

const MONTHS = 12;
/* Line 17b: "Enter 20% (0.20) of the distributions included on line 16 that are subject to the additional 20% tax". */
export const ADDITIONAL_TAX_RATE = 0.2;
/* Line 21: "Multiply line 20 by 10% (0.10)". */
export const FAILURE_TAX_RATE = 0.1;

/* One person's coverage in the year, as the Line 3 Limitation Chart reads it month by month. */
export interface CoverageYear {
  /* Months the person was an eligible individual on the 1st. */
  eligibleMonths: number;
  /* Of those, the months with family coverage (own, or the spouse's: ::line-3::b01 rule 1). */
  familyMonths: number;
  /* The coverage on December 1 when the last-month rule applies (::line-3::b01 rule 2); else undefined. */
  decemberCoverage?: HsaCoverageType;
  /* 55 or older at the end of the year. */
  age55: boolean;
  /* Married (a joint or a separate return). */
  married: boolean;
}

/*
 * Eligible for some months of the year and not all 12: whether the person was
 * eligible on December 1 (the last-month rule) is then a question. With 12
 * months the person was eligible on December 1.
 */
export const partYear = (months: number | undefined): boolean =>
  months !== undefined && months > 0 && months < MONTHS;

const selfOnlyMonths = (year: CoverageYear) => atLeast(0, year.eligibleMonths - year.familyMonths);

/*
 * The chart's monthly amounts: self-only $4,300, $5,300 at 55; family $8,550,
 * $9,550 "If, at the end of 2025, you were unmarried and age 55 or older"
 * (::figure-line-3-limitation-chart::b01).
 *
 * DECISION (2026-12-01, by the author, 8889-1): the chart gives $5,300 for a
 * self-only month at 55 with no word about marriage (::figure-line-3-limitation-chart::b01); the
 * Note says "If you are married and had family coverage at any time during the
 * year, the additional contribution amount is figured on line 7 and is not
 * included on line 3" (::line-3::b03). The engine follows the chart: a married
 * person's self-only months keep the $1,000 on line 3, and line 7 counts only
 * the family months, because the Line 7 worksheet counts only months with
 * family coverage (::line-7::b01) and the Note would leave the self-only
 * months with no additional amount anywhere.
 */
export function monthlyAmount(
  coverage: HsaCoverageType,
  year: CoverageYear,
  limits = LIMITS_2025,
): number {
  if (coverage === "self-only") return limits.selfOnly + (year.age55 ? limits.additional : 0);
  return limits.family + (year.age55 && !year.married ? limits.additional : 0);
}

/* The Line 3 Limitation Chart and Worksheet: the monthly amounts added, divided by 12 (cents kept). */
export function line3Worksheet(year: CoverageYear, limits = LIMITS_2025): number {
  const total =
    year.familyMonths * monthlyAmount("family", year, limits) +
    selfOnlyMonths(year) * monthlyAmount("self-only", year, limits);
  return total / MONTHS;
}

/*
 * Line 3 (::line-3::b01, b02). Eligible on December 1: the person is
 * eligible all year with the December coverage, and enters the greater of the
 * worksheet and the full amount for that coverage (rules 2 to 4; with no
 * change of coverage the two agree or the full amount is larger). Otherwise
 * the worksheet (rule 5). Rounded to the dollar.
 */
export function line3Limit(year: CoverageYear, limits = LIMITS_2025): number {
  const worksheet = line3Worksheet(year, limits);
  if (year.decemberCoverage === undefined) return roundDollars(worksheet);
  return roundDollars(Math.max(worksheet, monthlyAmount(year.decemberCoverage, year, limits)));
}

/* Every month counts as family: family on December 1 under the last-month rule, or 12 family months. */
export const familyEveryMonth = (year: CoverageYear): boolean =>
  year.decemberCoverage === "family" || year.familyMonths >= MONTHS;

/*
 * Line 7, the Additional Contribution Amount Worksheet (::line-7::b01,
 * ::additional-contribution-amount-worksheet::b01): $1,000 times the months
 * with family coverage as an eligible individual, divided by 12. Blank unless
 * the person is 55 or older, married and has a family month.
 */
export function line7Additional(year: CoverageYear, limits = LIMITS_2025): number | undefined {
  if (!year.married || !year.age55) return undefined;
  const months = year.decemberCoverage === "family" ? MONTHS : year.familyMonths;
  if (months <= 0) return undefined;
  return roundDollars((limits.additional * months) / MONTHS);
}

/*
 * Line 6 for spouses with separate HSAs and family coverage (::line-6::b01,
 * b02). share is this person's part of the family limit (0 to 1). Family every
 * month: line 5 times the share. Otherwise the four steps: line 5 refigured
 * with the family months only, less the spouse's part, plus the self-only
 * months' limit.
 */
export function line6Split(
  line5: number,
  line4: number,
  year: CoverageYear,
  share: number,
  limits = LIMITS_2025,
): number {
  if (familyEveryMonth(year)) return roundDollars(line5 * share);
  const step1 = atLeast(0, (year.familyMonths * limits.family) / MONTHS - line4);
  const step3 = step1 - step1 * (1 - share);
  const step4 = (selfOnlyMonths(year) * monthlyAmount("self-only", year, limits)) / MONTHS;
  return roundDollars(step3 + step4);
}

/* Why the 20% tax may not apply (::exceptions-to-the-additional-20-tax::b01). */
export interface TwentyPercentException {
  /* "before_year": 65 by December 31, 2024, so every 2025 distribution comes after. */
  age65: "before_year" | "during_year" | "not_reached";
  disabled: boolean;
  /* The part of line 16 paid before the exception began (needed when it began in 2025). */
  taxableBeforeException?: number;
}

/*
 * Lines 17a and 17b: the part of line 16 that meets no exception, and whether
 * some part does. "Enter on line 17b only 20% (0.20) of any amount included on
 * line 16 that does not meet any of the exceptions" (::b01). Death is not
 * modeled (the account then ceases to be an HSA, ::death-of-account-beneficiary::b01).
 * subject is undefined while the part paid before the exception is missing.
 */
export function twentyPercentSubject(
  line16: number,
  exception: TwentyPercentException,
): { subject: number | undefined; excepted: boolean } {
  if (line16 <= 0) return { subject: 0, excepted: false };
  if (exception.age65 === "before_year") return { subject: 0, excepted: true };
  const startsDuringYear = exception.disabled || exception.age65 === "during_year";
  if (!startsDuringYear) return { subject: line16, excepted: false };
  const before = exception.taxableBeforeException;
  if (before === undefined) return { subject: undefined, excepted: true };
  const subject = Math.min(atLeast(0, before), line16);
  return { subject, excepted: subject < line16 };
}

/* Line 17b: 20% of the part subject to the tax; blank when none is. */
export function line17bTax(subject: number): number | undefined {
  return subject > 0 ? roundDollars(subject * ADDITIONAL_TAX_RATE) : undefined;
}

/*
 * The contributions for the earlier year that the last-month rule allowed:
 * "Enter on line 18 the excess of the amount contributed over the redetermined
 * amount", the redetermined amount being the Line 3 worksheet of the year of
 * the contribution with the months actually eligible (::line-18::b01). The
 * family amount is the person's share of it; the $1,000 is not shared
 * (::line-3::b02, rule 6). Cents kept, as Pub. 969 shows them
 * (irs-pub-969-2025::sec::limit-on-contributions::b04).
 */
export function lastMonthRuleExcess(
  failure: {
    contributed: number;
    selfOnlyMonths: number;
    familyMonths: number;
    familyShare: number;
    age55: boolean;
  },
  limits: HsaLimits,
): number {
  const additional = failure.age55 ? limits.additional : 0;
  const total =
    failure.selfOnlyMonths * (limits.selfOnly + additional) +
    failure.familyMonths * (limits.family * failure.familyShare + additional);
  return atLeast(0, failure.contributed - total / MONTHS);
}

/*
 * Line 9, the Employer Contribution Worksheet
 * (::employer-contribution-worksheet::b01): "1. Enter the employer
 * contributions reported on your 2025 Form W-2, box 12, code W", "2. Enter
 * employer contributions made in 2025 for tax year 2024", "3. Subtract line 2
 * from line 1", "4. Enter employer contributions made in 2026 for tax year
 * 2025", "5. ... Add lines 3 and 4". Blank with neither code W nor line 4.
 */
export function employerWorksheet(
  codeW: number | undefined,
  priorYear: number | undefined,
  nextYear: number | undefined,
): number | undefined {
  if (codeW === undefined && nextYear === undefined) return undefined;
  const line3 = atLeast(0, sum(codeW, priorYear === undefined ? undefined : -priorYear));
  return roundDollars(sum(line3, nextYear));
}

/*
 * "Excess employer contributions are the excess, if any, of your employer's
 * contributions over your limitation on line 8. If you made a qualified HSA
 * funding distribution (line 10) ... reduce your limitation (line 8) by that
 * distribution" (::excess-employer-contributions::b01).
 */
export const excessEmployerContributions = (
  line8: number,
  line9: number,
  line10: number | undefined,
): number => atLeast(0, line9 - atLeast(0, line8 - (line10 ?? 0)));

/* Line 21: 10% of line 20; blank when line 20 is 0. */
export function line21Tax(line20: number): number | undefined {
  return line20 > 0 ? roundDollars(line20 * FAILURE_TAX_RATE) : undefined;
}
