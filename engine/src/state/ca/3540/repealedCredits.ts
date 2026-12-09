/*
 * The repealed credits FTB 3540 Part I carries over on Form 540: the Credit
 * Table's "Repealed Credits with Carryover Provisions" whose form is FTB 3540
 * (ca-540-sched-p-inst-2025::sec::credit-table::b05 to ::b08), in the order the
 * table prints them, with the section of Schedule P (540) Part III where each
 * offsets tax. The enterprise zone (176), LAMBRA (198), MEA (211) and TTA
 * (210) carryovers have their own forms ("Do not use form FTB 3540 to claim
 * the following carryover credits", ca-3540-inst-2025::sec::part-i-credit-carryover::b01).
 *
 * A credit's carryover limit, in years, where the FTB 3540 instructions give
 * one; none means "until exhausted" (the instructions name no limit).
 */

export type RepealedCreditSection = "A2" | "B2";

export interface RepealedCredit {
  code: string;
  /* The Credit Table's name, for column (b) and the Schedule P (540) line. */
  name: string;
  section: RepealedCreditSection;
  /* "Offset Tax in Section: B2 C": the credit can also reduce AMT in Section C. */
  alsoSectionC?: boolean;
  /* The carryover limit in years; undefined: no limit. */
  carryoverYears?: number;
  /* The latest taxable year the instructions allow the credit to have been incurred. */
  lastOriginationYear?: number;
}

export const REPEALED_CREDITS: ReadonlyArray<RepealedCredit> = [
  { code: "175", name: "Agricultural Products", section: "A2" },
  { code: "196", name: "Commercial Solar Electric System", section: "B2" },
  // ca-3540-inst-2025::sec::code-181::b01
  { code: "181", name: "Commercial Solar Energy", section: "B2", alsoSectionC: true },
  // "up to seven years", TY 2012-2016 only (ca-3540-inst-2025::sec::code-224::b01)
  {
    code: "224",
    name: "Donated Fresh Fruits or Vegetables",
    section: "A2",
    carryoverYears: 7,
    lastOriginationYear: 2016,
  },
  { code: "194", name: "Employee Ridesharing", section: "A2" },
  { code: "190", name: "Employer Child Care Contribution", section: "A2" },
  { code: "189", name: "Employer Child Care Program", section: "A2" },
  { code: "191", name: "Employer Ridesharing (Large)", section: "A2" },
  { code: "192", name: "Employer Ridesharing (Small)", section: "A2" },
  { code: "193", name: "Employer Ridesharing (Transit Passes)", section: "A2" },
  { code: "182", name: "Energy Conservation", section: "A2" },
  // "up to 15 years" (ca-3540-inst-2025::sec::code-203::b01)
  { code: "203", name: "Enhanced Oil Recovery", section: "A2", carryoverYears: 15 },
  // "up to 11 years", costs before 2018 (ca-3540-inst-2025::sec::credit-218::b01)
  {
    code: "218",
    name: "Environmental Tax",
    section: "A2",
    carryoverYears: 11,
    lastOriginationYear: 2017,
  },
  { code: "207", name: "Farmworker Housing", section: "A2" },
  { code: "160", name: "Low-Emission Vehicles", section: "A2" },
  // "up to five years": TY 2020 only for 240, TY 2021 for 241 (ca-3540-inst-2025::sec::code-240::b01, ::code-241::b01)
  {
    code: "240",
    name: "Main Street Small Business Tax",
    section: "A2",
    carryoverYears: 5,
    lastOriginationYear: 2020,
  },
  {
    code: "241",
    name: "Main Street Small Business Tax II",
    section: "A2",
    carryoverYears: 5,
    lastOriginationYear: 2021,
  },
  { code: "185", name: "Orphan Drug", section: "B2" },
  { code: "184", name: "Political Contributions", section: "A2" },
  { code: "174", name: "Recycling Equipment", section: "A2" },
  { code: "186", name: "Residential Rental & Farm Sales", section: "A2" },
  { code: "171", name: "Ridesharing", section: "A2" },
  { code: "200", name: "Salmon & Steelhead Trout Habitat Restoration", section: "A2" },
  // ca-3540-inst-2025::sec::code-180::b01
  { code: "180", name: "Solar Energy", section: "B2", alsoSectionC: true },
  { code: "179", name: "Solar Pump", section: "A2" },
  { code: "178", name: "Water Conservation", section: "A2" },
  { code: "161", name: "Young Infant", section: "A2" },
];

/*
 * Codes 201 and 202 are "(Corporations only)" (ca-3540-inst-2025::sec::code-201::b01,
 * ::code-202::b01) and are not in the Credit Table of Schedule P (540).
 */
export const CORPORATION_ONLY_CODES: ReadonlyArray<string> = ["201", "202"];

export const repealedCreditOf = (code: string) =>
  REPEALED_CREDITS.find((credit) => credit.code === code);

const NO_LIMIT = Number.POSITIVE_INFINITY;

/*
 * DECISION (2026-11-28, by the author): the FTB 3540 credits take their
 * Schedule P (540) lines after every credit the engine already places in the
 * same section (Section A2: FTB 3541, 3807, 3831, 3554, 3814, 3821, 3820,
 * 3808, 3548, 3547; Section B2: FTB 3541, 3805Z, 3809, 3531, 3592, 3835,
 * 3503, and before FTB 3801-CR's passive credits, with FTB 3523's research
 * and FTB 3521's low-income housing credits among them). Among
 * themselves, a credit with a limited carryover goes first, the shorter limit
 * before the longer, then the credits with no limit; a tie keeps the Credit
 * Table's printed order.
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - Section A2: "complete column (a) through column (d) for each credit in
 *   each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01): no order.
 * The engine keeps the credits it already places on their lines, as decision
 * A151 did for the College Access credit, and applies the carryover rule of
 * decisions A147 to A150 inside the new group; the Credit Table's order breaks
 * a tie, as in decision A150. The text allows either order, so a 5-year Main
 * Street carryover after the unlimited disabled access credit is allowed. One
 * order for every return; it changes dollars only when the tax left cannot
 * cover every credit of the section.
 */
export function orderOfUse(codes: ReadonlyArray<string>): string[] {
  const index = (code: string) => REPEALED_CREDITS.findIndex((credit) => credit.code === code);
  const limit = (code: string) => repealedCreditOf(code)?.carryoverYears ?? NO_LIMIT;
  const sectionRank = (code: string) => (repealedCreditOf(code)?.section === "B2" ? 1 : 0);
  return [...codes].sort(
    (first, second) =>
      sectionRank(first) - sectionRank(second) ||
      limit(first) - limit(second) ||
      index(first) - index(second),
  );
}
