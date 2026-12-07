/*
 * The 2025 credit rates per metric ton of Part III lines 1g, 2g and 3i, and
 * of Schedule E line 17, as one table: each tier holds the disposal rate
 * (line 1g) and the rate of injection and utilization (lines 2g and 3i).
 * The instructions print every rate (irs-8933-inst-2025::sec::how-to-figure-the-credit::b03,
 * b04; line-28a::b01 to line-28c::b02); none is figured here.
 */

import type { CarbonOxidePath } from "../../facts/index.js";

export type RateTier =
  | "old_equipment"
  | "new_equipment_2018"
  | "after_2022"
  | "after_july_4_2025"
  | "direct_air_capture";

interface TierRates {
  disposal: number;
  other: number;
  /* Schedule E line 17's boxes for the two rates; undefined: the schedule prints no box. */
  scheduleEBoxes: { disposal?: string; other?: string };
}

export const RATE_TABLE: Readonly<Record<RateTier, TierRates>> = {
  // "$28.43 per metric ton for line 1g. $14.21 per metric ton for lines 2g and 3i" with the section 45Q(b)(3) election (how-to-figure-the-credit::b03; line-28a::b01).
  old_equipment: {
    disposal: 28.43,
    other: 14.21,
    scheduleEBoxes: { disposal: "17a", other: "17b" },
  },
  // "$46.96 per metric ton for line 1g. $32.54 per metric ton for lines 2g and 3i" (b04; line-28b::b01).
  new_equipment_2018: {
    disposal: 46.96,
    other: 32.54,
    scheduleEBoxes: { disposal: "17c", other: "17d" },
  },
  // "For any tax year after 2022, and before July 5, 2025 ... $17 ... $12" (b04; line-28c::b01).
  after_2022: { disposal: 17, other: 12, scheduleEBoxes: { disposal: "17e", other: "17f" } },
  // "After July 4, 2025, ... $17 per metric ton for lines 1g, 2g, and 3i" (b04; line-28c::b01). Schedule E line 17 has no box for $17 on line 2g or 3i.
  after_july_4_2025: { disposal: 17, other: 17, scheduleEBoxes: { disposal: "17e" } },
  // "the section 45Q(b)(1)(B) applicable dollar amounts for DAC facilities ... $36 ... $26" (b04; line-28c::b02).
  direct_air_capture: {
    disposal: 36,
    other: 26,
    scheduleEBoxes: { disposal: "17g", other: "17h" },
  },
};

/* "Effective August 16, 2022, in the case of any equipment placed in service before February 9, 2018, the credit will apply to qualified carbon oxide captured ... before ... January 1, 2023" (application-of-section-45q-for-certain::b01). */
export const NEW_EQUIPMENT_FROM = "2018-02-09";
/* Lines 18 and 28b: placed in service "before 2023"; the 45Q(b)(1) amounts after 2022. */
export const AFTER_2022_FROM = "2023-01-01";
/* "After July 4, 2025" (line-28c::b01). */
export const AFTER_JULY_4_2025_FROM = "2025-07-05";

const OLD_EQUIPMENT_GAP =
  "The credit for carbon capture equipment placed in service before February 9, 2018, applies only to carbon oxide captured before January 1, 2023 (irs-8933-inst-2025::sec::application-of-section-45q-for-certain::b01), and the form has no 2025 rate for it: check the date, or make the section 45Q(f)(6) election for an applicable facility (line 29).";
const F6_DATE_GAP =
  "The section 45Q(f)(6) election applies only to an applicable facility placed in service before February 9, 2018 (IRC § 45Q(f)(6)(B)(i); 26 CFR § 1.45Q-2(g)(4)(i)), and this facility's placed-in-service date is on or after February 9, 2018.";

export interface RateInputs {
  placedInService: string;
  directAirCapture: boolean;
  section45QB3Election: boolean;
  section45QF6Election: boolean;
}

/*
 * The tier of a facility, or the gap of equipment with no 2025 rate. The
 * section 45Q(f)(6) election treats the facility as "placed in service on
 * February 9, 2018" (section-45q-f-6-election::b01), and line 29 sends it to
 * line 28b's rates; the section 45Q(b)(3) election (line 28) then takes the
 * old-equipment rates as for any equipment from that date (line-28a::b01).
 */
/*
 * DECISION (2026-11-28, by the author): equipment placed in service in 2023
 * takes the $17 and $12 amounts. The instructions for line 28c: "If you
 * answered 'No' to line 28 and your carbon capture facility and equipment
 * were placed in service after 2023, and before July 5, 2025, determine the
 * credit ... using $17 ... and ... $12" (irs-8933-inst-2025::sec::line-28c::b01).
 * The form: "c If you answered 'No' to line 28 and your carbon capture
 * equipment was placed in service after 2022, and before July 5, 2025"
 * (irs-8933-face-2025::sec::face-part-i::b06), and the general instructions:
 * "For any tax year after 2022, and before July 5, 2025 ... $17 ... $12"
 * (how-to-figure-the-credit::b04). The engine follows the form: line 28b
 * covers equipment "placed in service before 2023", so "after 2023" would
 * leave 2023 with no rate. docs/rule-decisions.md, "Decided by the author".
 */
export function rateTierOf(inputs: RateInputs): RateTier | { gap: string } {
  if (inputs.section45QF6Election && inputs.placedInService >= NEW_EQUIPMENT_FROM) {
    return { gap: F6_DATE_GAP };
  }
  const placed = inputs.section45QF6Election ? NEW_EQUIPMENT_FROM : inputs.placedInService;
  if (placed < NEW_EQUIPMENT_FROM) return { gap: OLD_EQUIPMENT_GAP };
  if (inputs.section45QB3Election) return "old_equipment";
  if (placed < AFTER_2022_FROM) return "new_equipment_2018";
  if (inputs.directAirCapture) return "direct_air_capture";
  return placed < AFTER_JULY_4_2025_FROM ? "after_2022" : "after_july_4_2025";
}

/* The rate of a sequestration path in a tier: line 1g for disposal, lines 2g and 3i for the others. */
export const rateOf = (tier: RateTier, path: CarbonOxidePath): number =>
  path === "disposal" ? RATE_TABLE[tier].disposal : RATE_TABLE[tier].other;

/* Schedule E line 17's box for the path, or undefined when the schedule prints none. */
export const scheduleEBoxOf = (tier: RateTier, path: CarbonOxidePath): string | undefined =>
  path === "disposal"
    ? RATE_TABLE[tier].scheduleEBoxes.disposal
    : RATE_TABLE[tier].scheduleEBoxes.other;
