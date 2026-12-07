/*
 * Form 8838-P rules as pure functions: the dates of line 1 and the text of
 * line 5 for one contribution. No dollar amount is computed on this form.
 */

import {
  appliesGainDeferral,
  hasRecognizedGainProperty,
  section721cDaysInMonth,
  type ParsedSection721cContribution,
  type Section721cDate,
  type Section721cYearEnd,
} from "../../facts/index.js";

export const TAX_YEAR = 2025;

/*
 * The engine prepares a calendar-year Form 1040, so the U.S. transferor's tax
 * year closes on December 31 (QUESTIONS.md item 1).
 */
export const TRANSFEROR_YEAR_END: Section721cYearEnd = { month: 12, day: 31 };

/*
 * Line 1a, first part: "through the date that is 96 months after the close of
 * the tax year that includes the date of the contribution"
 * (irs-8838p-form-2025::sec::line-1a::b01; 26 CFR 1.721(c)-6(b)(5)(i),
 * cfr-26-2025::sec::s1.721(c)-6::b-5-i).
 */
export const GAIN_DEFERRAL_MONTHS = 96;

/*
 * Line 1a, second part: "for the subsequent two years through the date that
 * is 72 months after the close of such tax year" (line-1a::b01;
 * cfr-26-2025::sec::s1.721(c)-6::b-5-ii).
 */
export const ALLOCATION_MONTHS = 72;

/* The partnership tax year that includes the contribution and the two after it (cfr-26-2025::sec::s1.721(c)-6::b-5-ii). */
export const ALLOCATION_PARTNERSHIP_YEARS = 3;

/*
 * Line 1b: "through the date that is 60 months after the close of the tax
 * year that includes that date of the contribution"
 * (irs-8838p-form-2025::sec::line-1b::b01; cfr-26-2025::sec::s1.721(c)-6::b-5-iii).
 */
export const RECOGNIZED_GAIN_MONTHS = 60;

const MONTHS_PER_YEAR = 12;

/* One extension of line 1: the tax year ended, and the date tax may be assessed on or before. */
export interface Extension {
  taxYearEnded: Section721cDate;
  assessBy: Section721cDate;
}

/* The close of the U.S. transferor's tax year that is the calendar year `year`. */
export const transferorYearClose = (year: number): Section721cDate => ({
  ...TRANSFEROR_YEAR_END,
  year,
});

/*
 * The date `months` months after `date`. The day stays, or becomes the last
 * day of a shorter month: 96 months after December 31, 2025 is December 31, 2033.
 */
export function monthsAfter(date: Section721cDate, months: number): Section721cDate {
  const monthIndex = date.month - 1 + months;
  const monthOfYear = monthIndex % MONTHS_PER_YEAR;
  const year = date.year + (monthIndex - monthOfYear) / MONTHS_PER_YEAR;
  const month = monthOfYear + 1;
  const day =
    date.day <= section721cDaysInMonth(month, year)
      ? date.day
      : section721cDaysInMonth(month, year);
  return { year, month, day };
}

const extensionFor = (transferorYear: number, months: number): Extension => {
  const taxYearEnded = transferorYearClose(transferorYear);
  return { taxYearEnded, assessBy: monthsAfter(taxYearEnded, months) };
};

/* A month and day falls on or before another in the same year. */
const onOrBefore = (date: Section721cYearEnd, end: Section721cYearEnd): boolean =>
  date.month < end.month || (date.month === end.month && date.day <= end.day);

/*
 * The calendar year in which the partnership tax year that includes the
 * contribution ends: the year of the contribution when the contribution falls
 * on or before the partnership's year end, else the next year.
 */
export function partnershipYearEndYear(
  contribution: Section721cDate,
  partnershipYearEnd: Section721cYearEnd,
): number {
  return onOrBefore(contribution, partnershipYearEnd) ? contribution.year : contribution.year + 1;
}

/*
 * The U.S. transferor's tax years with or within which the three partnership
 * tax years end: the year that includes the contribution, and the two after
 * it. For a calendar-year transferor each partnership year ends in its own
 * calendar year.
 */
export function allocationYears(
  contribution: Section721cDate,
  partnershipYearEnd: Section721cYearEnd,
): number[] {
  const first = partnershipYearEndYear(contribution, partnershipYearEnd);
  return Array.from({ length: ALLOCATION_PARTNERSHIP_YEARS }, (_, offset) => first + offset);
}

/* Line 1a, first part: the gain deferral contribution's tax year and its 96-month date. */
export const gainDeferralExtension = (contribution: Section721cDate): Extension =>
  extensionFor(contribution.year, GAIN_DEFERRAL_MONTHS);

/*
 * DECISION (2026-11-28, by the author, 8838-p-1): which tax year the book and
 * tax allocation part of line 1a names, and from which close its 72 months run.
 * The instructions: "A U.S. transferor must also agree to extend the period of
 * limitations under Regulations section 1.721(c)-6(b)(5)(ii) for the subsequent
 * two years through the date that is 72 months after the close of such tax
 * year" (irs-8838p-form-2025::sec::line-1a::b01), where "such tax year" reads
 * as the tax year that includes the contribution. The regulation: items
 * "allocated to the U.S. transferor in the partnership's taxable year that
 * includes the date of the gain deferral contribution and the subsequent two
 * years, through the date that is 72 months after the close of such taxable
 * year with which, or within which, the partnership's taxable year ends"
 * (cfr-26-2025::sec::s1.721(c)-6::b-5-ii). The engine follows the regulation,
 * which the instructions name and which the form files "annually" under
 * (how-to-file::b01): each year's form names the transferor's tax year in
 * which one of the three partnership years ends, and 72 months after its
 * close. The instructions do not settle the date, and the form's single
 * blank holds one year. The regulation's annual reporting rule agrees: it is
 * "with respect to the partnership taxable year that ends with, or within,
 * the taxable year of the U.S. transferor, beginning with the partnership's
 * taxable year that includes the date of the gain deferral contribution",
 * and it includes "On Form 8838-P, an extension of the period of limitations
 * ... as described in paragraph (b)(5)(ii)"
 * (cfr-26-2025::sec::s1.721(c)-6::b-3, b-3-ii). Example: a contribution on
 * August 15, 2025 to a partnership whose year ends June 30 prints nothing here
 * on the 2025 form, and 12/31/2026 and 12/31/2032 on the 2026 form.
 */
export function allocationExtension(
  contribution: Section721cDate,
  partnershipYearEnd: Section721cYearEnd,
  taxYear: number,
): Extension | undefined {
  return allocationYears(contribution, partnershipYearEnd).includes(taxYear)
    ? extensionFor(taxYear, ALLOCATION_MONTHS)
    : undefined;
}

/* Line 1b: the recognized-gain contribution's tax year and its 60-month date. */
export const recognizedGainExtension = (contribution: Section721cDate): Extension =>
  extensionFor(contribution.year, RECOGNIZED_GAIN_MONTHS);

/* The three extensions of line 1 on this year's form; each is absent when it does not apply. */
export interface LineOne {
  gainDeferral?: Extension;
  allocation?: Extension;
  recognizedGain?: Extension;
}

/*
 * The extensions this year's form for one contribution holds ("How To File",
 * irs-8838p-form-2025::sec::how-to-file::b01):
 * - a gain deferral contribution files "for the tax year in which the gain
 *   deferral contribution is made and annually as required under Regulations
 *   section 1.721(c)-6(b)(5)", that is, also for each tax year in which one of
 *   the three partnership years ends (allocationExtension, DECISION 8838-p-1);
 * - a contribution that is not a gain deferral contribution files "for the tax
 *   year in which the contribution is made" only when it falls within five
 *   partnership tax years following a partnership tax year that included a gain
 *   deferral contribution (cfr-26-2025::sec::s1.721(c)-6::b-5-iii).
 * Undefined when the contribution files no form this year.
 */
export function lineOne(
  value: ParsedSection721cContribution,
  taxYear: number,
): LineOne | undefined {
  const date = value.contributionDate;
  if (date === undefined || date.year > taxYear) return undefined;
  const madeThisYear = date.year === taxYear;
  const deferral = appliesGainDeferral(value);
  const allocation =
    deferral && value.partnershipYearEnd !== undefined
      ? allocationExtension(date, value.partnershipYearEnd, taxYear)
      : undefined;
  const recognizedGain =
    hasRecognizedGainProperty(value) &&
    madeThisYear &&
    value.withinFivePartnershipYearsOfPriorGainDeferral === true;
  const gainDeferralFiles = deferral && (madeThisYear || allocation !== undefined);
  if (!gainDeferralFiles && !recognizedGain) return undefined;
  return {
    gainDeferral: gainDeferralFiles ? gainDeferralExtension(date) : undefined,
    allocation,
    recognizedGain: recognizedGain ? recognizedGainExtension(date) : undefined,
  };
}
