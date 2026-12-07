/*
 * Schedule E (Form 8933), the section 45Q(f)(3)(B) election. The owner of the
 * carbon capture equipment "elect[s] under section 45Q(f)(3)(B) to allow the credit
 * to that person", one schedule "for each credit claimant", and "must provide
 * each credit claimant with a copy" (irs-8933-inst-2025::sec::schedule-e-election-certification::b01,
 * section-45q-f-3-b-election::b03). One fact is one Schedule E:
 *
 * - "made": the taxpayer elects for a facility of its own (a Form 8933
 *   facility fact). Its Part II line 4 goes to that Form 8933's line 1e, 2e
 *   or 3e (irs-8933-sche-face-2025::sec::face-part-ii::b02).
 * - "received": the copy an electing taxpayer gave the taxpayer, the credit
 *   claimant. Its Part II line 6 goes to the claimant's Form 8933 line 7, and
 *   the copy is attached (section-45q-f-3-b-election::b05).
 *
 * The taxpayer states each answer from the election and its contracts; a
 * received copy is the electing taxpayer's own schedule.
 */

import type { PassiveCreditActivity } from "./generalBusinessCredit.js";

type FactRow = { key: string; value: unknown; category: string };

/* Part I line 12: what the credit claimant did with the carbon oxide. */
export type CarbonOxidePath = "disposal" | "injection" | "utilization";

export interface CarbonOxideParty {
  name: string;
  tin: string;
  address: string;
}

/* Part I Section 1 of a received copy, as the electing taxpayer's schedule prints it. */
export interface ElectingTaxpayerFacility {
  /* Line 4. */
  captureFacilityLocation: string;
  /* Line 5, YYYY-MM-DD: the carbon capture equipment's placed-in-service date. */
  placedInService: string;
  /* Line 6. */
  industrialFacilityType: string;
  /* Line 7a, 7b. */
  registrationNumber?: string;
  eggrtIds?: string;
  /* Lines 17g and 17h: the DAC rates apply. */
  directAirCapture: boolean;
  /* Line 16: the section 45Q(b)(3) election of the old-equipment rates. */
  section45QB3Election: boolean;
}

export interface CarbonOxideElectionFactValue {
  role: "made" | "received";
  /* Made: the Form 8933 facility fact whose credit the election allows. */
  facilityKey?: string;
  /* Lines 1 to 3: the electing taxpayer (the taxpayer itself for "made"). */
  electingTaxpayer: CarbonOxideParty;
  /* Received: lines 4 to 7b, 16 and the DAC answer, from the copy. Made: from the facility fact. */
  electingFacility?: ElectingTaxpayerFacility;
  /* Lines 8 to 10. */
  creditClaimant: CarbonOxideParty;
  /* Line 11: the claimant is not a subcontractor ("If you can't answer 'Yes,' you can't elect"). */
  claimantNotSubcontractor: boolean;
  /* Line 12. */
  path: CarbonOxidePath;
  /* Lines 13 to 14b, for disposal or injection (box 12a or 12b). */
  disposalSite?: { location: string; registrationNumber?: string; eggrtIds?: string };
  /* Part II line 1, 2 or 3: the metric tons the claimant disposed of, injected or utilized. */
  claimantTons: number;
  /* Part II line 4: the metric tons whose credit the election allows the claimant. */
  tonsAllowed: number;
  /* Received: from an activity that is passive for the claimant (Form 3800 column (d)). */
  passive?: boolean;
  passiveActivity?: PassiveCreditActivity;
}

export interface CarbonOxideElectionFact {
  key: string;
  value: CarbonOxideElectionFactValue;
}

const CATEGORY = "other";
const ELECTION_PREFIX = "carbon_oxide.election.";

export const makeCarbonOxideElectionFactKey = (slug: string) => `${ELECTION_PREFIX}${slug}`;

export const isCarbonOxideElectionFactKey = (key: string) =>
  key.startsWith(ELECTION_PREFIX) &&
  key.length > ELECTION_PREFIX.length &&
  !key.slice(ELECTION_PREFIX.length).includes(".");

/* Every Schedule E fact, in the order recorded: the order of the schedules. */
export function getCarbonOxideElectionFacts(
  facts: ReadonlyArray<FactRow>,
): CarbonOxideElectionFact[] {
  return facts
    .filter((row) => row.category === CATEGORY && isCarbonOxideElectionFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as CarbonOxideElectionFactValue }));
}
