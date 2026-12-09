/*
 * Form 8838-P: one contribution of section 721(c) property to a section 721(c)
 * partnership, for which a U.S. transferor consents to extend the time to
 * assess tax (irs-8838p-form-2025::sec::purpose-of-form::b01). One fact per
 * contribution: line 5a holds one date of contribution, and line 1 speaks of
 * "the contribution described on line 5" (irs-8838p-form-2025::sec::face-page-1::b01),
 * so each contribution files its own form. A contribution of several
 * properties lists each one on line 5 (irs-8838p-form-2025::sec::line-5::b01).
 *
 * Every answer is stated. The engine does not decide whether property is
 * section 721(c) property, whether the partnership is a section 721(c)
 * partnership, or whether a contribution that is not a gain deferral
 * contribution falls within five partnership tax years after one: those turn
 * on Regulations sections 1.721(c)-1 to 1.721(c)-7, and the taxpayer or the
 * preparer answers them. A fact is a contribution the taxpayer reports on
 * Form 8838-P. The gain recognized on a contribution is recorded where it
 * lands (a Form 4797 sale, a Form 8949 row), never here. No document holds
 * these answers.
 */

import { isIsoDate } from "./depreciation.js";

type FactRow = { key: string; value: unknown; category: string };

/* One property of the contribution (line 5b). */
export interface Section721cProperty {
  /* Line 5b: "Description of the section 721(c) property". */
  description: string;
  /* "For each section 721(c) property, indicate whether the gain deferral method is being applied" (line-5::b01). */
  gainDeferralMethod: boolean;
}

/* Line 5c: "If the gain deferral contribution is subject to the tiered partnership rules ... identify all upper- and lower-tier partnerships" (line-5c::b01). */
export interface Section721cTierPartnership {
  tier: "upper" | "lower";
  name: string;
  /* An EIN or a foreign partnership's reference number, if any. */
  identifyingNumber?: string;
}

export interface Section721cContributionFactValue {
  /* Line 5a: YYYY-MM-DD. */
  contributionDate: string;
  /* Line 5b: at least one property. */
  properties: Section721cProperty[];
  /* Line 5c: the section 721(c) partnership (Regulations section 1.721(c)-1(b)(14)). */
  partnershipName: string;
  /* Line 5c: "identifying number, if any" (an EIN, or a foreign partnership's reference number). */
  partnershipIdentifyingNumber?: string;
  /*
   * The last day of the partnership's tax year, MM-DD (12-31 for a calendar
   * year). Needed only when a property applies the gain deferral method: the
   * line 1a allocation extension runs from the U.S. transferor's tax year
   * "with which, or within which, the partnership's taxable year ends"
   * (26 CFR 1.721(c)-6(b)(5)(ii), cfr-26-2025::sec::s1.721(c)-6::b-5-ii).
   */
  partnershipYearEnd?: string;
  /*
   * Line 1b: whether this contribution occurs within five partnership tax years
   * following a partnership tax year that included a gain deferral contribution
   * (26 CFR 1.721(c)-6(b)(5)(iii), cfr-26-2025::sec::s1.721(c)-6::b-5-iii;
   * irs-8838p-form-2025::sec::line-1b::b01). Needed only when a property does
   * not apply the gain deferral method.
   */
  withinFivePartnershipYearsOfPriorGainDeferral?: boolean;
  /* Line 5c, with the tiered partnership rules. Absent or empty: none. */
  tieredPartnerships?: Section721cTierPartnership[];
}

/* A month and day: the end of the partnership's tax year. */
export interface Section721cYearEnd {
  month: number;
  day: number;
}

/* A date with its parts as numbers. */
export interface Section721cDate extends Section721cYearEnd {
  year: number;
}

/* The recorded answers, each kept only when it has the right type. */
export interface ParsedSection721cContribution {
  contributionDate?: Section721cDate;
  properties: Array<Partial<Section721cProperty>>;
  partnershipName?: string;
  partnershipIdentifyingNumber?: string;
  partnershipYearEnd?: Section721cYearEnd;
  withinFivePartnershipYearsOfPriorGainDeferral?: boolean;
  tieredPartnerships: Array<Partial<Section721cTierPartnership>>;
}

export interface Section721cContributionFact {
  key: string;
  value: ParsedSection721cContribution;
  /* The answers the form needs that the fact does not hold. */
  missing: string[];
}

const CONTRIBUTION_CATEGORY = "other";
const CONTRIBUTION_PREFIX = "section_721c_contribution.";

export function makeSection721cContributionFactKey(contributionSlug: string): string {
  return `${CONTRIBUTION_PREFIX}${contributionSlug}`;
}

export function isSection721cContributionFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === CONTRIBUTION_PREFIX && parts[1] !== "";
}

/* Days in each month of a year that is not a leap year. */
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/* The number of days in a month of a year (Form 8838-P dates). */
export function section721cDaysInMonth(month: number, year: number): number {
  return month === 2 && isLeapYear(year) ? 29 : (DAYS_IN_MONTH[month - 1] ?? 0);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

/* A YYYY-MM-DD date that exists on the calendar. */
function calendarDateOf(value: unknown): Section721cDate | undefined {
  if (!isIsoDate(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) return undefined;
  return day <= section721cDaysInMonth(month, year) ? { year, month, day } : undefined;
}

/* An MM-DD month and day. February 29 is not a year end the engine takes (QUESTIONS.md). */
function monthDayOf(value: unknown): Section721cYearEnd | undefined {
  const date = calendarDateOf(typeof value === "string" ? `2025-${value}` : undefined);
  return date === undefined ? undefined : { month: date.month, day: date.day };
}

const recordsOf = (value: unknown): Array<Record<string, unknown>> =>
  Array.isArray(value) ? value.map((each) => (isRecord(each) ? each : {})) : [];

function propertyOf(row: Record<string, unknown>): Partial<Section721cProperty> {
  return {
    description: textOf(row.description),
    gainDeferralMethod: flagOf(row.gainDeferralMethod),
  };
}

function tierOf(row: Record<string, unknown>): Partial<Section721cTierPartnership> {
  return {
    tier: row.tier === "upper" || row.tier === "lower" ? row.tier : undefined,
    name: textOf(row.name),
    identifyingNumber: textOf(row.identifyingNumber),
  };
}

export function parseSection721cContribution(value: unknown): ParsedSection721cContribution {
  const row = isRecord(value) ? value : {};
  return {
    contributionDate: calendarDateOf(row.contributionDate),
    properties: recordsOf(row.properties).map(propertyOf),
    partnershipName: textOf(row.partnershipName),
    partnershipIdentifyingNumber: textOf(row.partnershipIdentifyingNumber),
    partnershipYearEnd: monthDayOf(row.partnershipYearEnd),
    withinFivePartnershipYearsOfPriorGainDeferral: flagOf(
      row.withinFivePartnershipYearsOfPriorGainDeferral,
    ),
    tieredPartnerships: recordsOf(row.tieredPartnerships).map(tierOf),
  };
}

const hasPropertyWithMethod = (
  value: ParsedSection721cContribution,
  gainDeferral: boolean,
): boolean => value.properties.some((property) => property.gainDeferralMethod === gainDeferral);

/* Some property of the contribution applies the gain deferral method. */
export const appliesGainDeferral = (value: ParsedSection721cContribution): boolean =>
  hasPropertyWithMethod(value, true);

/* Some property of the contribution does not apply the gain deferral method. */
export const hasRecognizedGainProperty = (value: ParsedSection721cContribution): boolean =>
  hasPropertyWithMethod(value, false);

/* The names of the answers in `needed` that are undefined, each with its prefix. */
const absent = (prefix: string, needed: Array<[string, unknown]>): string[] =>
  needed.filter(([, answer]) => answer === undefined).map(([name]) => `${prefix}${name}`);

/*
 * The answers a filed Form 8838-P needs and the fact lacks. The identifying
 * numbers are "if any" (the form face, line 5c), so they are optional; the
 * partnership's year end is needed only with the gain deferral method, and the
 * five-partnership-year lookback is needed only when a property does not apply
 * the gain deferral method.
 */
export function missingSection721cAnswers(value: ParsedSection721cContribution): string[] {
  const properties = value.properties.flatMap((property, index) =>
    absent(`properties.${index}.`, [
      ["description", property.description],
      ["gainDeferralMethod", property.gainDeferralMethod],
    ]),
  );
  const tiers = value.tieredPartnerships.flatMap((tier, index) =>
    absent(`tieredPartnerships.${index}.`, [
      ["tier", tier.tier],
      ["name", tier.name],
    ]),
  );
  return [
    ...absent("", [
      ["contributionDate", value.contributionDate],
      ["properties", value.properties.length > 0 ? true : undefined],
      ["partnershipName", value.partnershipName],
      ["partnershipYearEnd", appliesGainDeferral(value) ? value.partnershipYearEnd : true],
      [
        "withinFivePartnershipYearsOfPriorGainDeferral",
        hasRecognizedGainProperty(value)
          ? value.withinFivePartnershipYearsOfPriorGainDeferral
          : true,
      ],
    ]),
    ...properties,
    ...tiers,
  ];
}

/* Every contribution fact, in the order recorded: the order of the Forms 8838-P. */
export function getSection721cContributionFacts(
  facts: ReadonlyArray<FactRow>,
): Section721cContributionFact[] {
  return facts
    .filter(
      (row) => row.category === CONTRIBUTION_CATEGORY && isSection721cContributionFactKey(row.key),
    )
    .map((row) => {
      const value = parseSection721cContribution(row.value);
      return { key: row.key, value, missing: missingSection721cAnswers(value) };
    });
}
