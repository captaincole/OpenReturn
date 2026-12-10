/*
 * Facility-level qualification checks shared between Form 8933 Part III
 * (partIII.ts) and Schedule E made elections (election.ts): annual capture
 * minimums (IRC § 45Q(d)(2)), the 75% capture design capacity test for
 * electricity generating facilities (IRC § 45Q(d)(2)(B)(ii)), the 500,000-MT
 * section 45Q(f)(6) threshold, first-year annualization (26 CFR § 1.45Q-2(g)(3)(ii)),
 * underground CO2 production well exclusion (26 CFR § 1.45Q-2(d)(1)), and
 * the 80/20 rule investment ratio (26 CFR § 1.45Q-2(g)(5)).
 */

import type { CarbonOxideFacilityFactValue } from "../../facts/index.js";

/*
 * A qualified facility "captures not less than" 1,000 metric tons a year (a
 * DAC facility), 18,750 (an electricity generating facility) or 12,500 (any
 * other facility) (irs-8933-inst-2025::sec::how-to-figure-the-credit::b13).
 */
const CAPTURE_MINIMUM = { directAirCapture: 1000, electricityGenerating: 18750, other: 12500 };

/* IRC § 45Q(f)(6)(A): an applicable facility must capture at least 500,000 metric tons during the tax year. */
const F6_CAPTURE_MINIMUM = 500_000;

/* 26 CFR § 1.45Q-2(g)(3)(ii): for TY 2025, only equipment placed in service in 2025 may annualize. */
const TAX_YEAR_START = "2025-01-01";
const TAX_YEAR_END = "2025-12-31";

/*
 * An electricity generating facility is a qualified facility only if, "for any
 * carbon capture equipment for the applicable electric generating unit at such
 * facility, [it] has a capture design capacity of not less than 75% of the
 * baseline carbon oxide production of such unit"
 * (irs-8933-inst-2025::sec::how-to-figure-the-credit::b13; usc-26-2025::sec::s45q::d,
 * (d)(2)(B)(ii)). No line of the form asks it, so the facility fact states it
 * (meets75PercentCaptureDesignCapacity). A DAC facility and any other
 * facility that is not electricity generating have no such test.
 */
const hasDesignCapacityTest = (facility: CarbonOxideFacilityFactValue): boolean =>
  !facility.directAirCapture && facility.industrial?.electricityGenerating === true;

/* The facility's credit lines wait while an electricity generating facility does not state the 75% test. */
export const waitsForCaptureDesign = (facility: CarbonOxideFacilityFactValue): boolean =>
  hasDesignCapacityTest(facility) &&
  facility.industrial?.meets75PercentCaptureDesignCapacity === undefined;

const failsCaptureDesign = (facility: CarbonOxideFacilityFactValue): boolean =>
  hasDesignCapacityTest(facility) &&
  facility.industrial?.meets75PercentCaptureDesignCapacity === false;

/*
 * A facility that fails the test is not a qualified facility, so no credit is
 * allowed for it. The instructions print no lines for such a facility, so its
 * credit lines are a named gap, as for the other qualification tests
 * (QUESTIONS.md, Should-we item 4).
 */
const BELOW_75_PERCENT_GAP =
  "The electricity generating facility's carbon capture equipment has a capture design capacity below 75% of the unit's baseline carbon oxide production, so it is not a qualified facility and no credit is allowed for it (IRC § 45Q(d)(2)(B)(ii); irs-8933-inst-2025::sec::how-to-figure-the-credit::b13); the instructions print no lines for a facility that does not qualify.";

/*
 * The gap of a facility that fails its capture minimum, 75% design-capacity
 * test, or section 45Q(f)(6) 500,000-ton requirement. Line 15's aggregation of
 * several facilities meets the standard threshold together
 * (irs-8933-face-2025::sec::face-part-i::b03), and line 25a's annualized
 * first-year amount stands for the year's capture only when placed in service
 * during 2025 (26 CFR § 1.45Q-2(g)(3)(ii)).
 */
export function captureMinimumGap(facility: CarbonOxideFacilityFactValue): string | undefined {
  if (facility.section45QF6Election && facility.captured.total < F6_CAPTURE_MINIMUM) {
    return `The section 45Q(f)(6) election requires the applicable facility to capture not less than ${F6_CAPTURE_MINIMUM} metric tons of qualified carbon oxide during the tax year (IRC § 45Q(f)(6)(A); irs-8933-inst-2025::sec::section-45q-f-6-election::b01), and this facility captured ${facility.captured.total} metric tons.`;
  }
  if (failsCaptureDesign(facility)) return BELOW_75_PERCENT_GAP;
  if (facility.industrial?.aggregated === true) return undefined;
  const minimum = facility.directAirCapture
    ? CAPTURE_MINIMUM.directAirCapture
    : facility.industrial?.electricityGenerating === true
      ? CAPTURE_MINIMUM.electricityGenerating
      : CAPTURE_MINIMUM.other;
  const canAnnualize =
    facility.placedInService >= TAX_YEAR_START && facility.placedInService <= TAX_YEAR_END;
  const captured =
    canAnnualize && facility.annualizedCapture !== undefined
      ? facility.annualizedCapture
      : facility.captured.total;
  if (captured >= minimum) return undefined;
  return `The facility captured ${captured} metric tons, fewer than the ${minimum} a qualified facility of its type captures during the tax year (irs-8933-inst-2025::sec::how-to-figure-the-credit::b13), so no credit is allowed unless the facility is aggregated with others (line 15) or its first-year amount is annualized (line 25a).`;
}

/*
 * Part I lines 12a-12d and 26 CFR § 1.45Q-2(d)(1): an industrial facility
 * obtaining gas from a CO2 production well or natural subsurface spring is not
 * qualified unless both the commercially viable product exception (line 12c)
 * and an independent registered engineer's attestation letter (line 12d) apply.
 */
export function undergroundDepositGap(facility: CarbonOxideFacilityFactValue): string | undefined {
  if (facility.directAirCapture) return undefined;
  const deposits = facility.industrial?.undergroundDeposits;
  if (deposits?.productionWell !== true) return undefined;
  if (deposits.commerciallyViableException === true && deposits.engineerLetterAttached === true) {
    return undefined;
  }
  return "The facility obtains gas from a carbon dioxide production well or naturally occurring subsurface spring (line 12a) without both the commercially viable product exception (line 12c) and an independent registered engineer's attestation letter (line 12d), so it is not a qualified industrial facility (Form 8933, Part I, line 12d; 26 CFR § 1.45Q-2(d)(1)).";
}

/*
 * Part I lines 23c-23d and 26 CFR § 1.45Q-2(g)(5): under the 80/20 rule, the
 * fair market value of pre-existing equipment (line 23d(ii)) may not exceed
 * 20% of the total value (new equipment investment including qualifying
 * pipeline investment in line 23d(i), plus pre-existing equipment value).
 */
export function eightyTwentyGap(facility: CarbonOxideFacilityFactValue): string | undefined {
  const extra = facility.additionalEquipment;
  if (extra?.eightyTwentyRule !== true) return undefined;
  const newInv = extra.newEquipmentInvestment;
  const preexisting = extra.preexistingEquipmentValue;
  if (newInv === undefined || preexisting === undefined) {
    return "The 80/20 rule is checked (line 23c) without both new capture equipment investment (line 23d(i)) and pre-existing equipment fair market value (line 23d(ii)) needed to verify the 20% limit (26 CFR § 1.45Q-2(g)(5)).";
  }
  const total = newInv + preexisting;
  if (newInv < 0 || preexisting < 0 || total <= 0 || preexisting * 5 > total) {
    return `Pre-existing capture equipment fair market value (${preexisting}) exceeds 20% of total equipment value (${total}), failing the 80/20 rule for a new placed-in-service date (26 CFR § 1.45Q-2(g)(5)).`;
  }
  return undefined;
}

/* All facility-level qualification checks shared by Form 8933 Part III and made Schedule E elections. */
export function facilityQualificationGap(
  facility: CarbonOxideFacilityFactValue,
): string | undefined {
  return (
    captureMinimumGap(facility) ?? undergroundDepositGap(facility) ?? eightyTwentyGap(facility)
  );
}
