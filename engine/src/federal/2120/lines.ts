/*
 * Form 2120 rules with no fact reading: the multiple support test and what
 * one copy prints. The form has no amount lines; its arithmetic is the
 * comparison of shares of the person's total support.
 */

import type { MultipleSupportEligiblePerson, MultipleSupportFactValue } from "../../facts/index.js";
import { sum } from "../../money.js";
import { ssnOf, type SSN } from "../../values.js";

/* The return's tax year: "During the calendar year ____" (irs-2120-form-2025::sec::omb-no-1545-0074::b01). */
export const TAX_YEAR = 2025;

/* "over 10%": paid × 10 above the total, so exactly 10% is never over (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01). */
export const OVER_TEN_PERCENT_FACTOR = 10;

/* "over half": paid × 2 above the total, so exactly half is never over (same block). */
export const OVER_HALF_FACTOR = 2;

/* The form has four rows; "If there are more than four other eligible persons, attach a statement" (irs-2120-form-2025::sec::omb-no-1545-0074::b02). */
export const FORM_ROWS = 4;

export const paidOverTenPercent = (paid: number, total: number): boolean =>
  paid * OVER_TEN_PERCENT_FACTOR > total;

export const paidOverHalf = (paid: number, total: number): boolean =>
  paid * OVER_HALF_FACTOR > total;

/* The amounts the test compares; each other person is an eligible person. */
export interface SupportShares {
  totalSupport: number;
  supportYouPaid: number;
  otherSupportPaid: readonly number[];
}

export type SupportTestResult =
  { meets: true; listed: number[] } | { meets: false; reason: string };

/*
 * The multiple support test, conditions 1 to 3 of "Claiming a Qualifying
 * Relative" (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01):
 * 1. you and the other eligible persons together paid over half;
 * 2. you paid over 10%;
 * 3. no one alone paid over half.
 * A supporter who is not eligible is in the total only; when the eligible
 * persons paid over half together, no one else can have paid over half, so
 * condition 3 reads the eligible persons only. `listed` holds the indexes of
 * the other persons who paid over 10%: the form lists them, and each must
 * sign (condition 5). Pub 501's Example 1 lists Sam (35%) and not Bobbi or
 * Dani (10% each) (irs-pub-501-2025::sec::multiple-support-agreement::b02).
 */
export function multipleSupportTest(shares: SupportShares): SupportTestResult {
  const { totalSupport: total, supportYouPaid: you, otherSupportPaid: others } = shares;
  const eligibleTotal = sum(you, ...others);
  if (eligibleTotal > total) {
    return { meets: false, reason: "the amounts paid add to more than the total support" };
  }
  if (paidOverHalf(you, total)) {
    return {
      meets: false,
      reason: "the taxpayer paid over half of the support, so the usual support test applies",
    };
  }
  if (others.some((paid) => paidOverHalf(paid, total))) {
    return { meets: false, reason: "another eligible person alone paid over half of the support" };
  }
  if (!paidOverTenPercent(you, total)) {
    return { meets: false, reason: "the taxpayer did not pay over 10% of the support" };
  }
  if (!paidOverHalf(eligibleTotal, total)) {
    return {
      meets: false,
      reason: "the eligible persons together did not pay over half of the support",
    };
  }
  const listed = others.flatMap((paid, index) => (paidOverTenPercent(paid, total) ? [index] : []));
  return { meets: true, listed };
}

/* One row: an eligible person's name, SSN and address. Undefined while an answer is missing. */
export interface Form2120Row {
  name: string;
  ssn: SSN | undefined;
  address: string | undefined;
}

/* What one copy prints, for one qualifying relative. */
export interface Form2120Copy {
  dependentKey: string;
  /* The form2120.<slug> fact this copy reads (it may be missing). */
  factKey: string;
  qualifyingRelativeName: string;
  calendarYear: string;
  /* The other eligible persons who paid over 10%; undefined while the support answer is missing. */
  rows: Form2120Row[] | undefined;
  /* Why the copy cannot be printed (one sentence); every field is then a gap. */
  gap?: string;
}

/* "Address (number, street, apt. no., city, state, and ZIP code)", on one line. */
export function addressText(address: MultipleSupportEligiblePerson["address"]): string | undefined {
  if (address === undefined) return undefined;
  const street = address.line2 ? `${address.line1}, ${address.line2}` : address.line1;
  return `${street}, ${address.city}, ${address.state} ${address.zip}`;
}

export const rowOf = (person: MultipleSupportEligiblePerson): Form2120Row => ({
  name: `${person.firstName} ${person.lastName}`,
  ssn: ssnOf(person.ssn),
  address: addressText(person.address),
});

/* The listed persons with an answer still missing: SSN, address or the signed statement. */
export const waitsForAnswer = (person: MultipleSupportEligiblePerson): boolean =>
  ssnOf(person.ssn) === undefined ||
  person.address === undefined ||
  person.signedStatement === undefined;

export const noSignedStatement = (relativeName: string, person: MultipleSupportEligiblePerson) =>
  `${person.firstName} ${person.lastName} paid over 10% of ${relativeName}'s support and gave no signed statement waiving the claim, so the multiple support agreement does not hold (condition 5).`;

export const supportTestFails = (relativeName: string, reason: string) =>
  `${relativeName} is claimed under a multiple support agreement, but ${reason}.`;

/*
 * DECISION (2026-11-28, by the author): a fifth and later eligible person
 * goes on a second Form 2120 for the same relative, four rows to a page.
 * The form says "If there are more than four other eligible persons, attach
 * a statement to your return with the required information"
 * (irs-2120-form-2025::sec::omb-no-1545-0074::b02). Pub 501 lets any
 * declaration serve: "Form 2120, Multiple Support Declaration, can be used
 * for this purpose" (irs-pub-501-2025::sec::multiple-support-agreement::b01)
 * and "attach Form 2120, or a similar declaration" (::b02). A second Form
 * 2120 carries the required information (each person's name, SSN and
 * address) under the same relative, year and statement, so the engine
 * needs no new kind of output.
 */
export function pagesOf(copy: Form2120Copy): Form2120Copy[] {
  const rows = copy.rows;
  if (rows === undefined || rows.length <= FORM_ROWS) return [copy];
  const pages: Form2120Copy[] = [];
  for (let first = 0; first < rows.length; first += FORM_ROWS) {
    pages.push({ ...copy, rows: rows.slice(first, first + FORM_ROWS) });
  }
  return pages;
}

/*
 * The rows of one relative from the support answer, or why they cannot
 * print: the support test fails or a listed person did not sign. `waits` is
 * true while a listed person's answer is missing. Past four rows, pagesOf
 * splits them across copies.
 */
export function supportRows(
  relativeName: string,
  support: MultipleSupportFactValue,
): { rows?: Form2120Row[]; gap?: string; waits: boolean } {
  const test = multipleSupportTest({
    totalSupport: support.totalSupport,
    supportYouPaid: support.supportYouPaid,
    otherSupportPaid: support.otherEligiblePersons.map((person) => person.supportPaid),
  });
  if (!test.meets) return { gap: supportTestFails(relativeName, test.reason), waits: false };
  const listed = test.listed.map((index) => support.otherEligiblePersons[index]!);
  const refused = listed.find((person) => person.signedStatement === false);
  if (refused !== undefined) return { gap: noSignedStatement(relativeName, refused), waits: false };
  return { rows: listed.map(rowOf), waits: listed.some(waitsForAnswer) };
}
