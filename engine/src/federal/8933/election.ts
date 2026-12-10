/*
 * Schedule E (Form 8933) as figures: the boxes of Part I lines 15 to 17 and
 * the arithmetic of Part II (irs-8933-sche-face-2025::sec::face-part-i::b02 to
 * face-part-ii::b02). Form 8933 reads them too: an election the taxpayer made
 * adds its line 4 to the facility's line 1e, 2e or 3e, and a received copy's
 * line 6 is a row of line 7.
 */

import {
  getCarbonOxideElectionFacts,
  getCarbonOxideFacilityFacts,
  type CarbonOxideElectionFact,
  type CarbonOxideFacilityFactValue,
  type CarbonOxidePath,
  type ElectingTaxpayerFacility,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { sameTin } from "./cells.js";
import { receivedElectionCertificationGap } from "./certifications.js";
import { electionCredit } from "./lines.js";
import { facilityQualificationGap, waitsForCaptureDesign } from "./qualification.js";
import {
  AFTER_2022_FROM,
  NEW_EQUIPMENT_FROM,
  rateOf,
  rateTierOf,
  scheduleEBoxOf,
  type RateTier,
} from "./rates.js";

/* Line 15's boxes: a to c for equipment placed in service from February 9, 2018, through 2022; d to f after 2022. */
const BOXES_BEFORE_2023: Readonly<Record<CarbonOxidePath, string>> = {
  disposal: "15a",
  injection: "15b",
  utilization: "15c",
};
const BOXES_AFTER_2022: Readonly<Record<CarbonOxidePath, string>> = {
  disposal: "15d",
  injection: "15e",
  utilization: "15f",
};

export interface ElectionFigures {
  facility: ElectingTaxpayerFacility;
  /* Undefined with a gap: equipment with no 2025 rate (rates.ts). */
  tier?: RateTier;
  gap?: string;
  box15?: string;
  /* Line 16: the old-equipment rates, only with box 15a, 15b or 15c. */
  oldRatesElected: boolean;
  box17?: string;
  rate?: number;
  /* Part II lines 4 to 8. */
  tonsAllowed: number;
  credit?: number;
  tonsKept: number;
  creditKept?: number;
}

const NO_FACILITY_GAP =
  "The election names no Form 8933 facility of the taxpayer's (facilityKey), so Part I Section 1 and the rate cannot be figured.";
/* Line 11: "If you can't answer 'Yes,' you can't elect to allow the credit claimant to claim any of your credit" (irs-8933-sche-face-2025::sec::face-part-i::b01). */
const SUBCONTRACTOR_GAP =
  "The electing taxpayer does not attest that the credit claimant isn't a subcontractor (line 11), so the election cannot allow the claimant any credit.";
const TONS_ALLOWED_GAP =
  "Schedule E Part II line 4 metric tons allowed to the credit claimant must be between 0 and the claimant's tons on lines 1 to 3 (26 CFR § 1.45Q-1(h)(3)).";
const NOT_EQUIPMENT_OWNER_GAP =
  "Only the owner of the carbon capture equipment may make a section 45Q(f)(3)(B) election for post-February 8, 2018 or section 45Q(f)(6) equipment (IRC § 45Q(f)(3)(A)(ii), (B); 26 CFR § 1.45Q-2(c)).";
const UTILIZATION_EXCEEDS_CAPTURE_GAP =
  "Utilized qualified carbon oxide on a made Schedule E election cannot exceed the metric tons measured at the source of capture (26 CFR § 1.45Q-4(b)(2)).";

/* Section 1 lines 4 to 7b of an election the taxpayer makes, from its Form 8933 facility. */
export function electingFacilityOf(
  facility: CarbonOxideFacilityFactValue,
  industrialFacilityType: string,
): ElectingTaxpayerFacility {
  const captureFacilityLocation =
    facility.address?.trim() ||
    (facility.coordinates !== undefined
      ? `${facility.coordinates.latitude}, ${facility.coordinates.longitude}`
      : "");
  return {
    captureFacilityLocation,
    placedInService: facility.placedInService,
    industrialFacilityType,
    registrationNumber:
      facility.transfer?.registrationNumber ?? facility.electivePayment?.registrationNumber,
    eggrtIds: facility.eggrtIds,
    directAirCapture: facility.directAirCapture,
    section45QB3Election: facility.section45QB3Election,
  };
}

/* Line 6 of Section 1 and line 11 of Form 8933: what kind of facility captured the carbon oxide. */
export function industrialFacilityTypeOf(facility: CarbonOxideFacilityFactValue): string {
  if (facility.directAirCapture) return "Direct air capture facility";
  if (facility.industrial?.electricityGenerating) return "Electricity generating facility";
  return facility.industrial?.nature ?? "Industrial facility";
}

function facilityOf(
  inputs: ResolverInputs,
  fact: CarbonOxideElectionFact,
): { facility?: ElectingTaxpayerFacility; f6: boolean; own?: CarbonOxideFacilityFactValue } {
  const value = fact.value;
  if (value.role === "received") return { facility: value.electingFacility, f6: false };
  const own = getCarbonOxideFacilityFacts(inputs.facts).find(
    (each) => each.key === value.facilityKey,
  );
  if (own === undefined) return { f6: false };
  const type = industrialFacilityTypeOf(own.value);
  return {
    facility: electingFacilityOf(own.value, type),
    f6: own.value.section45QF6Election,
    own: own.value,
  };
}

/*
 * Every figure of one Schedule E.
 *
 * DECISION (2026-11-28, by the author): Schedule E takes the section 45Q(b)(3)
 * old-equipment rates only for equipment placed in service from February 9,
 * 2018, through 2022. Text A, Form 8933 line 28a: "If you answered 'Yes' to
 * line 28, determine the credit (1) using $28.43 on Part III, line 1g"
 * (irs-8933-inst-2025::sec::line-28a::b01), with no date limit. Text B,
 * Schedule E line 16: "If box 15a, 15b, or 15c was checked, check here if you
 * elect to claim the credit rates for equipment placed in service prior to
 * February 9, 2018" (irs-8933-sche-face-2025::sec::face-part-i::b04), and boxes
 * 15a to 15c are equipment "placed in service ... on or after February 9,
 * 2018, and before 2023" (face-part-i::b02). The engine follows Text B on
 * Schedule E and Text A on Form 8933: each form is filled by its own text.
 *
 * DECISION (2026-11-28, by the author): Schedule E line 6 multiplies the
 * claimant's tons by the line 17 rate, with no five-times amount. Text A,
 * the schedule: "Multiply line 4 by line 5", line 5 "Credit rate from Part I,
 * line 17", whose boxes print the base rates ("$36 for DAC equipment placed in
 * service after 2022", irs-8933-sche-face-2025::sec::face-part-ii::b02,
 * face-part-i-2::b03). Text B: "the amount of the credit rates ... are
 * multiplied by 5 if any one of the following requirements are met"
 * (irs-8933-inst-2025::sec::increased-credit-amount-for-facilities::b02). The
 * engine follows Text A: the form's arithmetic wins, and Form 8933 line 7
 * adds the claimant's line 6 with no multiplier either.
 */
export function electionFigures(
  inputs: ResolverInputs,
  fact: CarbonOxideElectionFact,
): ElectionFigures | { gap: string } {
  const { facility, f6, own } = facilityOf(inputs, fact);
  if (facility === undefined) return { gap: NO_FACILITY_GAP };
  const { role, path, tonsAllowed, claimantTons } = fact.value;
  const validF6 = f6 && facility.placedInService < NEW_EQUIPMENT_FROM;
  const placed = validF6 ? NEW_EQUIPMENT_FROM : facility.placedInService;
  const before2023 = placed >= NEW_EQUIPMENT_FROM && placed < AFTER_2022_FROM;
  // Line 16: "If box 15a, 15b, or 15c was checked, check here if you elect ..." (face-part-i::b04).
  const oldRatesElected = before2023 && facility.section45QB3Election;
  const tier = rateTierOf({
    placedInService: facility.placedInService,
    directAirCapture: facility.directAirCapture,
    section45QB3Election: oldRatesElected,
    section45QF6Election: f6,
  });
  const tonsKept = Math.max(0, claimantTons - tonsAllowed);
  const gap =
    typeof tier === "object"
      ? tier.gap
      : !fact.value.claimantNotSubcontractor
        ? SUBCONTRACTOR_GAP
        : tonsAllowed < 0 || tonsAllowed > claimantTons
          ? TONS_ALLOWED_GAP
          : role === "made" && own !== undefined && !own.ownsEquipment
            ? NOT_EQUIPMENT_OWNER_GAP
            : role === "made" && own !== undefined
              ? (facilityQualificationGap(own) ??
                (path === "utilization" &&
                (claimantTons > own.captured.total || tonsAllowed > own.captured.total)
                  ? UTILIZATION_EXCEEDS_CAPTURE_GAP
                  : undefined))
              : role === "received"
                ? receivedElectionCertificationGap(inputs, fact)
                : undefined;
  if (gap !== undefined) {
    return { facility, gap, oldRatesElected, tonsAllowed, tonsKept };
  }
  const rate = rateOf(tier as RateTier, path);
  // Lines 6 and 8 wait while the taxpayer's own facility waits for its 75% answer (qualification.ts).
  const waits = role === "made" && own !== undefined && waitsForCaptureDesign(own);
  return {
    facility,
    tier: tier as RateTier,
    box15: before2023 ? BOXES_BEFORE_2023[path] : BOXES_AFTER_2022[path],
    oldRatesElected,
    box17: scheduleEBoxOf(tier as RateTier, path),
    rate,
    tonsAllowed,
    // Line 6: "Multiply line 4 by line 5"; line 8: "Multiply line 7 by line 5".
    credit: waits ? undefined : electionCredit(tonsAllowed, rate),
    tonsKept,
    creditKept: waits ? undefined : electionCredit(tonsKept, rate),
  };
}

/* Lines 1e, 2e and 3e: the line 4 tons of each election the taxpayer made for the facility, by path. */
export function tonsAllowedToOthers(
  inputs: ResolverInputs,
  facilityKey: string,
  path: CarbonOxidePath,
): number | undefined {
  const own = getCarbonOxideFacilityFacts(inputs.facts).find((each) => each.key === facilityKey);
  if (own !== undefined && !own.value.ownsEquipment) return undefined;
  const made = getCarbonOxideElectionFacts(inputs.facts).filter(
    ({ value }) =>
      value.role === "made" &&
      value.facilityKey === facilityKey &&
      value.path === path &&
      value.claimantNotSubcontractor &&
      value.tonsAllowed > 0,
  );
  if (made.length === 0) return undefined;
  return sum(...made.map(({ value }) => value.tonsAllowed));
}

/* The received copies: the credit claimant's elections (line 7). */
export const receivedElections = (inputs: ResolverInputs) =>
  getCarbonOxideElectionFacts(inputs.facts).filter(({ value }) => value.role === "received");

/*
 * Schedule A line 17 and Schedule F Part III line 14: "Check here if you
 * attest that the supplier of qualified carbon oxide elected to allow you to
 * claim ... If you checked the box, attach Schedule E": the taxpayer holds a
 * valid received Schedule E from that supplier (digit-normalized TIN) for one
 * of the paths. When a supplier has multiple capture facilities on Schedule F,
 * disambiguate using captureFacilityLocation.
 */
export function supplierElectedToYou(
  inputs: ResolverInputs,
  supplierEin: string,
  paths: ReadonlyArray<CarbonOxidePath>,
  disambiguate?: { facilityNameAndLocation?: string; multipleForSameSupplier: boolean },
): boolean {
  const matches = receivedElections(inputs).filter(
    ({ value }) =>
      sameTin(value.electingTaxpayer.tin, supplierEin) &&
      paths.includes(value.path) &&
      value.claimantNotSubcontractor &&
      value.tonsAllowed > 0,
  );
  if (matches.length === 0) return false;
  if (!disambiguate?.multipleForSameSupplier) return true;
  const target = disambiguate.facilityNameAndLocation?.trim().toLowerCase();
  if (!target) return true;
  return matches.some(({ value }) => {
    const location = value.electingFacility?.captureFacilityLocation.trim().toLowerCase();
    if (!location) return true;
    return target.includes(location) || location.includes(target);
  });
}
