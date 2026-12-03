/*
 * The qualified performing artist tests (irs-2106-inst-2025::sec::line-10::b02, b03):
 * 1. services in the performing arts as an employee for at least two employers;
 * 2. wages of $200 or more from at least two of them;
 * 3. allowable performing-arts expenses of more than 10% of the gross income from
 *    the performing arts;
 * 4. AGI of $16,000 or less before deducting them (Schedule 1 line 12, which
 *    reads AGI; performingArtistAgiTest).
 * A married person files jointly unless the spouses lived apart all year; on a
 * joint return tests 1–3 are each spouse's own (one fact each) and test 4 is
 * the couple's. "Lived apart all year" is the fact's own answer, else the
 * return's (Form 1040 line 6d's question).
 */

import { SPOUSE_KEYS, type EmployeeBusinessExpensesFactValue } from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";

/* Tests 1 and 2: at least two employers, each paying $200 or more. */
export const MIN_PERFORMING_ARTS_EMPLOYERS = 2;
/* Test 3: expenses more than 10% of the performing-arts gross income. */
export const EXPENSES_SHARE_OF_GROSS_INCOME = 0.1;
/* Test 4: AGI of $16,000 or less before deducting the expenses. */
export const PERFORMING_ARTIST_AGI_LIMIT = 16_000;

const TESTS_MISSING =
  "A performing artist's fact does not state the employers paying $200 or more or the gross income from the performing arts (irs-2106-inst-2025::sec::line-10::b02).";

/*
 * Marital status "shall be determined under section 7703(a)"
 * (usc-26-2025::sec::s62::b-3): married at the end of the year, and a head of
 * household who is married but lived apart from the spouse for the last 6
 * months (section 7703(b)) is still married here. Undefined: not known.
 */
export interface Marriage {
  filingStatus: FilingStatus | undefined;
  married: boolean | undefined;
  livedApartAllYear: boolean | undefined;
}

/*
 * Tests 1–3 and the married rule: "if you are married, you must file a joint
 * return unless you lived apart from your spouse for all of 2025"
 * (irs-2106-inst-2025::sec::line-10::b03). True, false, a gap when the test
 * answers are missing, or the key of the answer the married rule waits for.
 */
export function performingArtistTests(
  fact: EmployeeBusinessExpensesFactValue,
  expenses: number,
  marriage: Marriage,
): boolean | string | { waits: string } {
  const employers = fact.performingArtsEmployersPaid200;
  const grossIncome = fact.performingArtsGrossIncome;
  if (employers === undefined || grossIncome === undefined) return TESTS_MISSING;
  if (marriage.filingStatus !== "married_filing_jointly" && marriage.livedApartAllYear !== true) {
    if (marriage.married === undefined) return { waits: SPOUSE_KEYS.livedApartLastSixMonths };
    if (marriage.married && marriage.livedApartAllYear === undefined)
      return { waits: SPOUSE_KEYS.livedApartAllYear };
    if (marriage.married) return false;
  }
  return (
    employers >= MIN_PERFORMING_ARTS_EMPLOYERS &&
    expenses > EXPENSES_SHARE_OF_GROSS_INCOME * grossIncome
  );
}

/* Test 4: AGI before the performing-arts expenses is $16,000 or less. */
export function passesAgiTest(agiBeforeExpenses: number): boolean {
  return agiBeforeExpenses <= PERFORMING_ARTIST_AGI_LIMIT;
}
