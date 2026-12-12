/*
 * Who qualifies to file Form 2555 (irs-2555-inst-2025::sec::who-qualifies::b01):
 * "You meet the tax home test" and "either the bona fide residence test or the
 * physical presence test", subject to the 5-year revocation bar (IRC section
 * 911(e)(2)), citizenship/treaty eligibility for Part II (IRC section 911(d)(1)(A)),
 * nonresidence-statement resolution (26 CFR 1.911-2(c)(2)), and Cuba travel
 * restrictions (IRC section 911(d)(8)).
 */

import { isoDayOf } from "../../currency/rates.js";
import type { ForeignEarnedIncomeFactValue, PhysicalPresence } from "../../facts/index.js";
import {
  coversWholeYear,
  foreignTaxHomeIntervals,
  fullDaysAbroadWithTaxHome,
  isCubaLocation,
  isTwelveMonthPeriod,
  isUnitedStatesCitizenship,
  PHYSICAL_PRESENCE_DAYS,
  qualifyingDays,
  taxHomeCoversPeriod,
  type DateInterval,
} from "./dates.js";

const TAX_YEAR = 2025;
const YEAR_END = "2025-12-31";
const REVOCATION_BAR_YEARS = 5;

export type Qualification =
  | { qualifies: true; test: "bona_fide_residence" | "physical_presence" }
  | { qualifies: false; why: string }
  /* An answer is missing or is not a date: the form waits for it. */
  | { waiting: string };

const BOTH_TESTS =
  "The answers name both tests: complete either Part II or Part III of Form 2555, but not both (irs-2555-inst-2025::sec::line-9::b01).";
const CUBA_INCOME_GAP =
  "The time in Cuba was in violation of U.S. travel restrictions: income earned in Cuba isn't foreign earned income and housing expenses there aren't qualified housing expenses (IRC section 911(d)(8); irs-2555-inst-2025::sec::travel-to-cuba::b01), and the Form 2555 answers do not split the income or the housing expenses by country.";
const REVOCATION_YEAR_UNCONFIRMED =
  "Line 6d reports a prior revocation without an identifiable tax year: under IRC section 911(e)(2) (irs-2555-inst-2025::sec::choosing-the-exclusion-s::b02), re-election is barred for the next 5 tax years without IRS consent.";
const REVOCATION_CONSENT_UNCONFIRMED =
  "Line 6d reports an exclusion revocation within the 5-year re-election bar (2020–2024) without confirming IRS consent: under IRC section 911(e)(2) (irs-2555-inst-2025::sec::choosing-the-exclusion-s::b02), re-election requires IRS approval.";

function hasCubaLocation(value: ForeignEarnedIncomeFactValue): boolean {
  if (isCubaLocation(value.foreignAddress)) return true;
  if (value.taxHomes.some((home) => isCubaLocation(home.location))) return true;
  if (isCubaLocation(value.physicalPresence?.principalCountry)) return true;
  return (value.physicalPresence?.stays ?? []).some((stay) => isCubaLocation(stay.country));
}

/* Full days abroad with a foreign tax home, with every stay in Cuba left out (IRC section 911(d)(8)). */
function fullDaysOutsideCuba(presence: PhysicalPresence, intervals: readonly DateInterval[]) {
  const stays = presence.stays ?? [];
  if (stays.length === 0) {
    return isCubaLocation(presence.principalCountry)
      ? 0
      : fullDaysAbroadWithTaxHome(presence, intervals);
  }
  const outside = stays.filter((stay) => !isCubaLocation(stay.country));
  return outside.length === 0
    ? 0
    : fullDaysAbroadWithTaxHome({ ...presence, stays: outside }, intervals);
}

/*
 * Time in Cuba (IRC section 911(d)(8)): "if you were in Cuba in violation of
 * U.S. travel restrictions ... Any time spent in Cuba can't be counted in
 * determining if you qualify ... Any income earned in Cuba isn't considered
 * foreign earned income" (irs-2555-inst-2025::sec::travel-to-cuba::b01). Lawful
 * time changes nothing. In violation, the physical presence test counts its
 * days without the stays in Cuba, and a person who then falls short does not
 * qualify; one who still qualifies, or who claims bona fide residence, needs
 * the income earned in Cuba apart, which no answer gives (CUBA_INCOME_GAP).
 */
function cubaCheck(
  value: ForeignEarnedIncomeFactValue,
  intervals: readonly DateInterval[],
): Qualification | string | undefined {
  if (!hasCubaLocation(value)) return undefined;
  if (value.cubaTravelViolation === undefined) {
    return { waiting: "whether the time in Cuba was in violation of U.S. travel restrictions" };
  }
  if (!value.cubaTravelViolation) return undefined;
  const presence = value.physicalPresence;
  if (presence && fullDaysOutsideCuba(presence, intervals) < PHYSICAL_PRESENCE_DAYS) {
    return {
      qualifies: false,
      why: "fewer than 330 full days in a foreign country once the time in Cuba is left out (IRC section 911(d)(8))",
    };
  }
  return CUBA_INCOME_GAP;
}

function revocationYearOf(value: ForeignEarnedIncomeFactValue): number | undefined {
  if (value.revocationYear !== undefined) return value.revocationYear;
  if (value.revocation === undefined) return undefined;
  const years = [...value.revocation.matchAll(/\b(19\d{2}|20\d{2})\b/g)].map((match) =>
    Number(match[1]),
  );
  return years.length === 0 ? undefined : Math.max(...years);
}

/*
 * IRC section 911(e)(2): revoking an exclusion bars re-election for the next 5
 * tax years (for 2025, revocations for 2020–2024) without IRS consent.
 */
function revocationCheck(value: ForeignEarnedIncomeFactValue): Qualification | string | undefined {
  if (value.revocation === undefined && value.revocationYear === undefined) return undefined;
  const year = revocationYearOf(value);
  if (year === undefined) return REVOCATION_YEAR_UNCONFIRMED;
  if (year < TAX_YEAR - REVOCATION_BAR_YEARS) return undefined;
  if (year > TAX_YEAR) return REVOCATION_YEAR_UNCONFIRMED;
  if (value.revocationIrsConsent === false) {
    return {
      qualifies: false,
      why: `revoked an exclusion for ${year} without IRS consent within the 5-year re-election bar (IRC section 911(e)(2))`,
    };
  }
  if (value.revocationIrsConsent === true && year < TAX_YEAR) return undefined;
  return REVOCATION_CONSENT_UNCONFIRMED;
}

function bonaFide(
  value: ForeignEarnedIncomeFactValue,
  intervals: readonly DateInterval[],
): Qualification | string {
  const residence = value.bonaFideResidence;
  if (residence === undefined) return { waiting: "the bona fide residence answers" };
  // "If you answered 'Yes' to 13a and 'No' to 13b, you don't qualify as a bona fide resident" (face-part-ii::b01).
  if (residence.nonresidentStatement && !residence.foreignIncomeTaxRequired) {
    return { qualifies: false, why: "line 13a Yes and line 13b No: not a bona fide resident" };
  }
  // 26 CFR 1.911-2(c)(2); lines 13a-13b instructions: unresolved statement disqualifies.
  if (residence.nonresidentStatement && residence.foreignIncomeTaxRequired) {
    if (residence.adverseNonresidentDetermination === undefined) {
      return {
        waiting:
          "whether foreign authorities made an adverse determination on the nonresidence statement (26 CFR section 1.911-2(c)(2))",
      };
    }
    if (!residence.adverseNonresidentDetermination) {
      return {
        qualifies: false,
        why: "foreign authorities have not made an adverse determination on the nonresidence statement (26 CFR section 1.911-2(c)(2))",
      };
    }
  }
  if (!coversWholeYear(residence.began, residence.ended)) {
    return { qualifies: false, why: "the bona fide residence does not include an entire tax year" };
  }
  const began = isoDayOf(residence.began);
  const ended = residence.ended === undefined ? YEAR_END : isoDayOf(residence.ended);
  if (began === undefined || ended === undefined) {
    return { waiting: "a date in MM/DD/YYYY form" };
  }
  const endToCover = residence.ended === undefined && began > YEAR_END ? began : ended;
  if (!taxHomeCoversPeriod(began, endToCover, intervals)) {
    return {
      qualifies: false,
      why: "foreign tax home was not maintained throughout the period of bona fide residence (26 CFR section 1.911-2(a)(1)(i))",
    };
  }
  // "A U.S. resident alien who is a citizen or national of a country with which the United States has an income tax treaty in effect" (part-ii-taxpayers-qualifying-under::b01).
  if (!isUnitedStatesCitizenship(value.citizenship)) {
    if (value.treatyCountryNational === undefined) {
      return {
        waiting: "whether the person is a citizen or national of a U.S. income tax treaty country",
      };
    }
    if (!value.treatyCountryNational) {
      return {
        qualifies: false,
        why: "not a U.S. citizen nor a citizen or national of a country with a U.S. income tax treaty in effect: the bona fide residence test is not open (irs-2555-inst-2025::sec::part-ii-taxpayers-qualifying-under::b01)",
      };
    }
  }
  return { qualifies: true, test: "bona_fide_residence" };
}

function physicalPresence(
  value: ForeignEarnedIncomeFactValue,
  intervals: readonly DateInterval[],
): Qualification {
  const presence = value.physicalPresence;
  if (presence === undefined) return { waiting: "the physical presence answers" };
  if (!isTwelveMonthPeriod(presence)) {
    return {
      qualifies: false,
      why: "line 16 is not a period of 12 months in a row with part of it in 2025",
    };
  }
  if (fullDaysAbroadWithTaxHome(presence, intervals) < PHYSICAL_PRESENCE_DAYS) {
    return {
      qualifies: false,
      why: "fewer than 330 full days in a foreign country with a foreign tax home",
    };
  }
  return { qualifies: true, test: "physical_presence" };
}

export function qualification(value: ForeignEarnedIncomeFactValue): Qualification | string {
  if (value.bonaFideResidence && value.physicalPresence) return BOTH_TESTS;
  if (!value.bonaFideResidence && !value.physicalPresence) {
    return { waiting: "which test the taxpayer meets (Part II or Part III)" };
  }
  const revoked = revocationCheck(value);
  if (revoked !== undefined) return revoked;
  const days = qualifyingDays(value);
  if (days === undefined) return { waiting: "a date in MM/DD/YYYY form" };
  const taxHomes = foreignTaxHomeIntervals(value);
  if (taxHomes.kind === "waiting") return { waiting: "a date in MM/DD/YYYY form" };
  if (taxHomes.kind === "none") {
    return {
      qualifies: false,
      why: "no tax home in a foreign country (26 CFR section 1.911-2(a)(1))",
    };
  }
  const cuba = cubaCheck(value, taxHomes.intervals);
  if (cuba !== undefined) return cuba;
  const result = value.bonaFideResidence
    ? bonaFide(value, taxHomes.intervals)
    : physicalPresence(value, taxHomes.intervals);
  if (typeof result === "string") return result;
  if ("qualifies" in result && result.qualifies && days === 0) {
    return { qualifies: false, why: "no day of the qualifying period falls in 2025" };
  }
  return result;
}
