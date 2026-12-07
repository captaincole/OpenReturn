/*
 * FTB 3554, the California New Employment Credit: 35% of the qualified wages
 * of each qualified full-time employee, times the share of them that the net
 * increase in full-time employees covers (ca-3554-booklet-2025::sec::e-qualified-wages::b01,
 * ::part-ii-available-credit::b01). The credit is for taxable years that begin
 * before January 1, 2026 (::new-employment-credit::b01), so 2025 is its last
 * year with a current credit.
 *
 * No document comes with it: the employer keeps the Tentative Credit
 * Reservation (TCR) records and its payroll (::worksheet-1::b01, "Keep for
 * your records"). The taxpayer states:
 * - the business that generates the credit, with its head count for the base
 *   year and for 2025 (Part I) and one row for each qualified full-time
 *   employee (Worksheet 1);
 * - one fact per entity that passed a credit through on a Schedule K-1 (100S,
 *   541, 565 or 568) (line 22). The California K-1 itself is not in the
 *   engine: the credit is stated as the K-1 prints it;
 * - last year's carryover (line 23), from the 2024 FTB 3554 line 26;
 * - the credit to recapture for a qualified employee let go within 36 months
 *   (line 27; ::k-recapture::b01), 0 when none.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * One group of full-time employees for one year of Part I: those employed the
 * whole year, and one entry for each one employed for less than 52 weeks
 * (ca-3554-booklet-2025::sec::base-year::b02). Part-time employees are left
 * out ("Part-time employees are not included").
 */
export interface CaNewEmploymentHeadCount {
  /* Line 1 or 9: full-time hourly and salaried employees employed for the entire year. */
  fullYearEmployees: number;
  /* Lines 2 and 3 or 10 and 11: the hours each part-year hourly employee worked. */
  partYearHourlyHours: number[];
  /* Lines 5 and 6 or 13 and 14: the weeks each part-year salaried employee worked. */
  partYearSalariedWeeks: number[];
}

/*
 * One rate of pay in 2025 and the hours paid at it (Worksheet 1 columns (b)
 * and (e), ca-3554-booklet-2025::sec::worksheet-1::b02). An hourly rate, or an
 * annual salary for a salaried employee ("Wages for salaried employees must be
 * converted to an hourly amount", ::e-qualified-wages::b01). Only hours within
 * the 60 months that start on the hire date count (::e-qualified-wages::b01).
 */
export interface CaNewEmploymentWagePeriod {
  hourlyWage?: number;
  annualSalary?: number;
  hours: number;
}

/*
 * One qualified full-time employee for whom the taxpayer received a TCR and
 * who meets the booklet's tests (::all-taxpayers::b01, ::all-other-qualified-taxpayers::b01):
 * full time, one of the five conditions at hire, and, outside the SEAL
 * industries, at least half the work in a designated geographic area.
 */
export interface CaNewEmploymentEmployee {
  name: string;
  /* The first day the employee received wages, YYYY-MM-DD (::e-qualified-wages::b01). */
  hireDate: string;
  /* The 2025 rates of pay, the first one the starting wage when hired in 2025. */
  wagePeriods: CaNewEmploymentWagePeriod[];
}

/* The business that generates the credit: a sole proprietorship of the taxpayer or the spouse. */
export interface CaNewEmploymentBusinessFactValue {
  owner: "taxpayer" | "spouse";
  /* Line A: a TCR was received for every employee claimed (::questions-a-through-c::b01). */
  tentativeCreditReservationForAll: boolean;
  /* Line B: the business says it is in a SEAL industry (::seal-industries::b01). */
  sealIndustry: boolean;
  /* Line C: the six-digit Principal Business Activity code (::questions-a-through-c::b01). */
  principalBusinessActivityCode: string;
  /*
   * The business's six-digit NAICS code when line C uses one of the FTB 3554
   * PBA chart roll-up codes (561300, 711100, or 713200) that combine excluded
   * NAICS codes (561320, 711110, 713210; R&TC 17053.73(b)(14)(C)(i), (iii),
   * (iv)) with non-excluded industries. Optional otherwise.
   */
  naicsCode?: string;
  /*
   * Gross receipts less returns and allowances for 2024, the small business
   * test (::small-business-gross-receipts::b01). Needed for an excluded or
   * unresolved roll-up code, or for a non-SEAL business relocating without
   * comparable written offers (R&TC 17053.73(a)(4)(C)); not needed when
   * sexuallyOrientedBusiness is true.
   */
  priorYearGrossReceipts?: number;
  /*
   * The business is a sexually oriented business (R&TC 17053.73(b)(14)(C)(v)(I),
   * (b)(18)(C)(i); ::g-excluded-businesses::b03). Disqualified regardless of
   * small-business status. Absent: not one.
   */
  sexuallyOrientedBusiness?: boolean;
  /*
   * The business relocated into a designated geographic area without providing
   * each employee at its previous California location(s) a written offer of
   * employment at the new location with comparable compensation
   * (R&TC 17053.73(a)(4); ::relocating-businesses::b01). Small businesses
   * (< $2,000,000 gross receipts) and SEAL businesses are exempt. Absent: no.
   */
  relocatedToDgaWithoutComparableOffers?: boolean;
  /* The business is a disregarded single member LLC (::h-limitations::b01). Absent: run directly. */
  throughDisregardedSmllc?: boolean;
  /* Section A: "the year before the 1st qualified employee is hired" (::base-year::b01), four digits. */
  baseYear: string;
  /* The business first commenced doing business in California in 2025: line 8 is zero (::base-year::b03). */
  firstCommencedInCaliforniaThisYear?: boolean;
  /* Section A, lines 1 to 7; not needed when the business first commenced in 2025. */
  baseYearHeadCount?: CaNewEmploymentHeadCount;
  /* Section B, lines 9 to 15. */
  currentYearHeadCount: CaNewEmploymentHeadCount;
  /* Worksheet 1: each qualified full-time employee. */
  qualifiedEmployees: CaNewEmploymentEmployee[];
}

/* Line 22: one entity's pass-through credit (ca-3554-booklet-2025::sec::all-other-qualified-taxpayers::b02). */
export interface CaNewEmploymentPassThroughFactValue {
  /* The entity's name. */
  entityName: string;
  /* The entity's FEIN, as the Schedule K-1 prints it. */
  entityId: string;
  /* The entity's California Secretary of State file number, when the K-1 prints one. */
  entitySosFileNumber?: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
  /* The credit came through a disregarded single member LLC (::h-limitations::b01). */
  throughDisregardedSmllc?: boolean;
}

export interface CaNewEmploymentPassThroughFact {
  key: string;
  value: CaNewEmploymentPassThroughFactValue;
}

export const CA_NEW_EMPLOYMENT_KEYS = {
  /* A CaNewEmploymentBusinessFactValue. */
  business: "ca_new_employment.business",
  /*
   * Line 23: "Credit carryover from prior year" (the form), the 2024 FTB 3554
   * line 26. A number; 0 when none. The credit carries over "for five years"
   * (ca-3554-booklet-2025::sec::j-carryover::b01): a carryover still within it.
   */
  carryover: "prior_year.ca_new_employment_credit_carryover",
  /*
   * A boolean: a prior-year carryover on line 23 came from a disregarded single
   * member LLC. R&TC 17039(g)(2) applies the same regular-tax difference limit
   * to "any credit carryover from prior years" generated by the disregarded
   * business entity (ca-rtc-2025::sec::s17039::g-2;
   * ca-3554-booklet-2025::sec::h-limitations::b01). Absent: the carryover did
   * not come from a disregarded single member LLC.
   */
  carryoverDisregardedSmllc: "ca_new_employment.carryover_disregarded_smllc",
  /*
   * Line 27: the credit to recapture, "the amount for that taxable year and all
   * prior taxable years attributed to qualified wages paid to that employee"
   * (::k-recapture::b01), for a qualified employee terminated within 36 months
   * with no exception. A number; 0 when none.
   */
  recapture: "ca_new_employment.recapture",
} as const;

const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_new_employment_pass_through.";

export function makeCaNewEmploymentPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

export function isCaNewEmploymentPassThroughFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PASS_THROUGH_PREFIX && parts[1] !== "";
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaNewEmploymentPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaNewEmploymentPassThroughFact[] {
  return facts
    .filter(
      (row) =>
        row.category === PASS_THROUGH_CATEGORY && isCaNewEmploymentPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaNewEmploymentPassThroughFactValue }));
}
