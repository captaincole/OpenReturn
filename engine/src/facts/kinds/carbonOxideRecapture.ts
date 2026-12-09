/*
 * Schedule D (Form 8933), the recapture certification: "Use Schedule D (Form
 * 8933) if you're the operator or owner of the geological disposal site or
 * EOR project to report a recapture event" (irs-8933-inst-2025::sec::schedule-d-recapture-certification::b01).
 * One fact is one site's recapture event in 2025. Parts I and II describe the
 * site and the leak (the operator gives each owner a copy, face-part-ii-2::b02,
 * line 13); Part III is the taxpayer's, one for each supplier of the three
 * previous years (irs-8933-inst-2025::sec::part-iii-2::b01). The taxpayer
 * states each answer from the site's EPA filings and earlier Schedules B and C.
 */

import type { CarbonOxideParty } from "./carbonOxideElection.js";

type FactRow = { key: string; value: unknown; category: string };

/* One owner in one year of Part I line 1. */
export interface RecaptureSiteOwner {
  name: string;
  ein: string;
  address: string;
  operatingInterestPercent: number;
}

/* One year of a Part III supplier (rows 8A to 8C: the 1st, 2nd and 3rd previous tax years). */
export interface RecaptureSupplierYear {
  /* Column (d): the taxpayer's share of the year's carbon oxide subject to recapture from this supplier. */
  yourTons: number;
  /* Column (e): the credit rate of that year, dollars a metric ton. */
  rate: number;
  /* Column (f): the pro rata part of column (d) whose credit the supplier elected to allow the taxpayer (26 CFR § 1.45Q-5(g)(4)(i)). */
  electedTons: number;
}

export interface RecaptureSupplier {
  /* Lines 4 to 7. */
  name: string;
  ein: string;
  facilityNameAndLocation?: string;
  industrialFacilityType: string;
  /* Rows 8A to 8C. */
  years: [RecaptureSupplierYear, RecaptureSupplierYear, RecaptureSupplierYear];
}

export interface CarbonOxideRecaptureFactValue {
  /*
   * The Form 8933 facility fact that claimed the credits recaptured, when the
   * taxpayer captured the carbon oxide itself; absent: the credits came to the
   * taxpayer by election, and line 10 goes on the claimant's Form 8933.
   */
  facilityKey?: string;
  /* Part I line 1 rows A to D, each in columns (a) current year to (d) 3rd previous year. */
  owners: Array<
    [RecaptureSiteOwner?, RecaptureSiteOwner?, RecaptureSiteOwner?, RecaptureSiteOwner?]
  >;
  /* Part I lines 2 to 10. */
  project: {
    site: "geological_disposal" | "enhanced_oil_recovery";
    nameAndLocation: string;
    eorOperator?: { name: string; ein: string };
    otherOperators?: string;
    registrationNumbers?: string;
    eggrtIds?: string;
    /* Line 7, YYYY-MM. */
    injectionBegan: string;
    /* Lines 8a and 8b (YYYY-MM). */
    section43?: { projectName: string; certificationDate: string };
    /* Line 10, EOR only. */
    naturalGasRecovery?: boolean;
  };
  /* Part II line 1: qualified carbon oxide securely stored in 2025. */
  storedThisYear: number;
  /* Lines 2 and 3: leaked, and leaked that will migrate to the atmosphere. */
  leaked: number;
  leakedWillMigrate: number;
  /* Line 7. */
  regulatoryAgencies: string;
  /* Line 9 columns (b), one each for rows A to C: the stored carbon oxide of the year. */
  priorYearsStored: [number, number, number];
  /* Columns (d) to (h): up to five owners, each with its allocation for rows A to C. */
  allocations: Array<{
    name: string;
    ein: string;
    qualified: boolean;
    tons: [number, number, number];
  }>;
  /* Line 12. */
  allocationNotProRata: boolean;
  /* Part III lines 1 to 3: the taxpayer as the owner. */
  owner: CarbonOxideParty;
  /* Part III, one Schedule D for each. */
  suppliers: RecaptureSupplier[];
  /* 26 CFR § 1.45Q-5(f): monitoring ended before the leak, ending the recapture period. */
  monitoringEnded?: boolean;
  /* 26 CFR § 1.45Q-5(i): loss of containment from an excepted external event (e.g. volcanic activity or terrorist attack). */
  limitedException?: boolean;
  /* 26 CFR § 1.45Q-5(a): whether a section 45Q credit was previously claimed for the leaked carbon oxide; absent assumes true. */
  priorCreditClaimed?: boolean;
}

export interface CarbonOxideRecaptureFact {
  key: string;
  value: CarbonOxideRecaptureFactValue;
}

const CATEGORY = "other";
const RECAPTURE_PREFIX = "carbon_oxide.recapture.";

export const makeCarbonOxideRecaptureFactKey = (slug: string) => `${RECAPTURE_PREFIX}${slug}`;

export const isCarbonOxideRecaptureFactKey = (key: string) =>
  key.startsWith(RECAPTURE_PREFIX) &&
  key.length > RECAPTURE_PREFIX.length &&
  !key.slice(RECAPTURE_PREFIX.length).includes(".");

/* Every Schedule D fact, in the order recorded. */
export function getCarbonOxideRecaptureFacts(
  facts: ReadonlyArray<FactRow>,
): CarbonOxideRecaptureFact[] {
  return facts
    .filter((row) => row.category === CATEGORY && isCarbonOxideRecaptureFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as CarbonOxideRecaptureFactValue }));
}
