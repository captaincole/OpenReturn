/*
 * Form 8840 has no tax arithmetic. Its one rule with numbers is who can claim
 * the exception: the substantial presence test and the 183-day limit, from the
 * days of line 5. The rest of this file lays the stated answers on the boxes.
 */

import type { CloserConnectionFactValue } from "../../facts/index.js";
import { ISODate, isoDate } from "../../values.js";

/*
 * The substantial presence test: "at least: 31 days during 2025; and 183 days
 * during the period 2025, 2024, and 2023, counting all the days of physical
 * presence in 2025 but only 1/3 the number of days of presence in 2024 and
 * only 1/6 the number of days in 2023"
 * (irs-8840-form-2025::sec::substantial-presence-test::b01).
 */
export const SPT_CURRENT_YEAR_MINIMUM_DAYS = 31;
export const SPT_WEIGHTED_DAYS = 183;
export const SPT_FIRST_PRECEDING_YEAR_DIVISOR = 3;
export const SPT_SECOND_PRECEDING_YEAR_DIVISOR = 6;

/*
 * "You are not eligible for the closer connection exception if ... You were
 * present in the United States 183 days or more in calendar year 2025"
 * (general-instructions::b01).
 */
export const EXCEPTION_DAY_LIMIT = 183;

/* Line 20 has four boxes, a to d (face-part-iv::b01). */
export const LINE_20_BOXES = 4;

export interface DaysOfPresence {
  current: number;
  firstPreceding: number;
  secondPreceding: number;
}

/*
 * The weighted days of the test: 2025 + 2024 / 3 + 2023 / 6. Pub. 519's
 * example: 120 days in each year counts 120 + 40 + 20 = 180
 * (irs-pub-519-2025::sec::substantial-presence-test::b01). The fractions are
 * kept, not rounded: the statute multiplies by 1/3 and 1/6.
 */
export function weightedDays(days: DaysOfPresence): number {
  return (
    days.current +
    days.firstPreceding / SPT_FIRST_PRECEDING_YEAR_DIVISOR +
    days.secondPreceding / SPT_SECOND_PRECEDING_YEAR_DIVISOR
  );
}

/*
 * The test is met with at least 31 days in 2025 and at least 183 weighted
 * days. The comparison multiplies every term by 6 so that a fraction never
 * rounds: 6 × 2025 + 2 × 2024 + 2023 ≥ 6 × 183.
 */
export function meetsSubstantialPresenceTest(days: DaysOfPresence): boolean {
  const scale = SPT_SECOND_PRECEDING_YEAR_DIVISOR;
  const scaled =
    days.current * scale +
    days.firstPreceding * (scale / SPT_FIRST_PRECEDING_YEAR_DIVISOR) +
    days.secondPreceding;
  return days.current >= SPT_CURRENT_YEAR_MINIMUM_DAYS && scaled >= SPT_WEIGHTED_DAYS * scale;
}

/* Whether a stated claim files: when it does not, the reason and the rule. */
export type ClaimOutcome =
  | { files: true }
  | { files: false; reason: "no_substantial_presence" | "not_eligible"; rule: string };

/*
 * Who files, from the stated answers. A person who does not meet the test is
 * not a resident by it and needs no exception ("Even though you would
 * otherwise meet the substantial presence test", closer-connection-exception::b01).
 * A person who cannot claim it files no form: a lawful permanent resident at
 * any time in 2025 (general-instructions::b01; IRC § 7701(b)(1)(A)(i); 26 CFR
 * § 301.7701(b)-1(b)(1)); 183 days or more in 2025 (general-instructions::b01);
 * "If you checked the 'Yes' box on line 6, do not file Form 8840" (line-6::b01);
 * "If you had a tax home in the United States at any time during the year, do
 * not file Form 8840" (parts-ii-and-iii::b01); or Part III line 12 "No" on a
 * two-country claim (26 CFR § 301.7701(b)-2(e)(5), condition 5 of
 * closer-connection-to-two-foreign-countries::b01). An answer the test needs
 * that is missing files the form, so the missing answer is asked.
 */
export function claimOutcome(value: Partial<CloserConnectionFactValue>): ClaimOutcome {
  if (value.lawfulPermanentResident === true) {
    return { files: false, reason: "not_eligible", rule: "a lawful permanent resident in 2025" };
  }
  if (value.appliedForGreenCard === true) {
    return { files: false, reason: "not_eligible", rule: "line 6 is Yes" };
  }
  if (value.taxHomeInUnitedStates === true) {
    return { files: false, reason: "not_eligible", rule: "a tax home in the United States" };
  }
  if (value.taxHomeChanged === true && value.subjectToResidentTax === false) {
    return {
      files: false,
      reason: "not_eligible",
      rule: "line 12 is No (two-country claim requires resident tax status)",
    };
  }
  const days = daysOf(value);
  if (days === undefined) return { files: true };
  if (!meetsSubstantialPresenceTest(days)) {
    return {
      files: false,
      reason: "no_substantial_presence",
      rule: "the substantial presence test is not met",
    };
  }
  if (days.current >= EXCEPTION_DAY_LIMIT) {
    return { files: false, reason: "not_eligible", rule: "183 days or more in 2025" };
  }
  return { files: true };
}

/* Line 5's three years, when all three are stated. */
export function daysOf(value: Partial<CloserConnectionFactValue>): DaysOfPresence | undefined {
  const { daysPresent2025, daysPresent2024, daysPresent2023 } = value;
  if (daysPresent2025 === undefined || daysPresent2024 === undefined) return undefined;
  if (daysPresent2023 === undefined) return undefined;
  return {
    current: daysPresent2025,
    firstPreceding: daysPresent2024,
    secondPreceding: daysPresent2023,
  };
}

/*
 * Line 1: "enter your visa type and the date you entered the United States"
 * (specific-instructions::b01), as "B-2, 01/12/2025".
 */
export function line1Text(value: Partial<CloserConnectionFactValue>): string | undefined {
  if (value.visaOrStatus === undefined || value.entryDate === undefined) return undefined;
  return `${value.visaOrStatus}, ${ISODate.usSlash(isoDate(value.entryDate))}`;
}

/* "Your first name and initial": the first name, then the middle initial when there is one. */
export function firstNameAndInitial(
  first: string | undefined,
  initial: string | undefined,
): string | undefined {
  if (first === undefined) return undefined;
  return initial === undefined || initial === "" ? first : `${first} ${initial}`;
}

/*
 * Line 20, box a to d (index 0 to 3): one bank on each box, in the order
 * stated. A fifth bank has no box: "fits" is false and the boxes are a gap.
 */
export function line20Boxes(
  banks: ReadonlyArray<string>,
): { fits: true; boxes: Array<string | undefined> } | { fits: false } {
  if (banks.length > LINE_20_BOXES) return { fits: false };
  return { fits: true, boxes: Array.from({ length: LINE_20_BOXES }, (_, index) => banks[index]) };
}
