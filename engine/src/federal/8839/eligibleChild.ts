/*
 * The eligible child test (irs-8839-inst-2025::sec::general-instructions::b05):
 * "Any child under age 18. If the child turned 18 during the year, the child
 * is an eligible child for the part of the year they were under age 18", or
 * "Any disabled person. This is a person who is physically or mentally unable
 * to take care of himself or herself". Section 23(d)(2): an individual who
 * "(A) has not attained age 18, or (B) is physically or mentally incapable of
 * caring for himself" (usc-26-2025::sec::s23::d-2); section 137(d) uses the
 * same definition.
 *
 * An amount of a year when the child was 18 or older all year counts only for a
 * disabled child: the child fact's `disabled` answer is then asked. For the
 * year the child turned 18 the fact's amounts are the qualified expenses, those
 * paid while the child was under 18 (adoption.ts).
 */

import type { AdoptionChildFactValue } from "../../facts/index.js";
import { sum } from "../../money.js";

/* "Any child under age 18". */
const ELIGIBLE_AGE = 18;

/* The latest year of expensesPaidBefore2024. */
const YEAR_BEFORE_2024 = 2023;

/* The child was 18 or older all of `year`. */
const adultAllYear = (child: AdoptionChildFactValue, year: number) =>
  year > child.birthYear + ELIGIBLE_AGE;

/* An eligible child in `year`; undefined while the disability answer it needs is missing. */
export function eligibleIn(child: AdoptionChildFactValue, year: number): boolean | undefined {
  if (!adultAllYear(child, year) || child.disabled === true) return true;
  return child.disabled === false ? false : undefined;
}

export interface EligibleAmounts {
  /* The fact with the amounts of years when the child was not eligible left out (for lines 5 and 24 only). */
  child: AdoptionChildFactValue;
  /* The 2025 employer benefits are not for an eligible child: none can be excluded. */
  benefitsNotExcludable: boolean;
  /* The disability answer is missing for a year that holds an amount. */
  waits: boolean;
}

/* The amounts of each year that holds one, with the year. */
const amountYears = (child: AdoptionChildFactValue): Array<[number, number | undefined]> => [
  [YEAR_BEFORE_2024, child.expensesPaidBefore2024],
  [2024, child.expensesPaid2024],
  [2025, sum(child.expensesPaid2025, child.employerBenefits2025)],
];

/*
 * The child's amounts for Parts II and III. A special needs child final in
 * 2025 needs no amount (line-5::b01), so 2025 counts for that rule too.
 */
export function eligibleAmounts(child: AdoptionChildFactValue, line22: number): EligibleAmounts {
  const in2025 = eligibleIn(child, 2025);
  const yearsWithAmounts = amountYears(child).filter(([, amount]) => sum(amount) > 0);
  const waits =
    yearsWithAmounts.some(([year]) => eligibleIn(child, year) === undefined) ||
    ((child.specialNeeds === true || line22 > 0) && in2025 === undefined);
  const keep = (year: number, amount: number | undefined) =>
    eligibleIn(child, year) === false ? undefined : amount;
  return {
    child: {
      ...child,
      expensesPaidBefore2024: keep(YEAR_BEFORE_2024, child.expensesPaidBefore2024),
      expensesPaid2024: keep(2024, child.expensesPaid2024),
      expensesPaid2025: keep(2025, child.expensesPaid2025),
      specialNeeds: in2025 === false ? false : child.specialNeeds,
    },
    benefitsNotExcludable: in2025 === false,
    waits,
  };
}
