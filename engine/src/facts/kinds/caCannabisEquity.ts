/*
 * FTB 3821, the Cannabis Equity Tax Credit: $10,000 a year to an equity
 * licensee that the Department of Cannabis Control (DCC) approved for its fee
 * waiver and deferral program (ca-3821-inst-2025::sec::general-information::b01).
 * No official document states the approval to the taxpayer's return, so each
 * input is a stated answer:
 * - the taxpayer's own license (Part I and line 1): one fact per return.
 *   "Complete a separate form FTB 3821 for the credit generated"
 *   (ca-3821-inst-2025::sec::specific-line-instructions::b01), and "If you have
 *   multiple cannabis licenses for which you received fee waivers, enter only
 *   one" (::part-i-licensee-information::b01). The licensed business is the
 *   commercial cannabis activity that FTB 4197 states (caTaxExpenditure.ts);
 *   FTB 4197's CBIS row reads this credit, so the activity fact does not
 *   repeat it;
 * - last year's carryover of the own form (line 3, the 2024 FTB 3821 line 6);
 * - one fact per Schedule K-1 that passes the credit through (line 2): "Complete
 *   a separate form FTB 3821 for each Schedule K-1 you receive"
 *   (::line-2-pass-through-credit-from-schedule-k-1-100s-541-565-or-568::b01).
 *   The California K-1 is not in the engine: the credit is stated as the K-1's
 *   statement prints it.
 */

type FactRow = { key: string; value: unknown; category: string };

/* The taxpayer's own equity license: Part I lines A and B, and whether line 1 applies. */
export interface CaCannabisEquityLicenseeFactValue {
  /* Line A: "the name of the equity licensee as it appears on the license issued by the DCC". */
  licenseeName: string;
  /* Line B: "the license number of the equity licensee"; with more than one license, one of them. */
  licenseNumber: string;
  /*
   * The DCC approved the licensee, "including approval contingent upon the
   * availability of funds", for the fee waiver and deferral program, and "The
   * fee relief approval must be for the license period that begins during the
   * taxable year" (ca-3821-inst-2025::sec::b-qualified-taxpayer::b01). False:
   * no credit is generated this year, though last year's carryover still
   * prints on the form.
   */
  feeReliefApprovedForPeriod: boolean;
  /*
   * The license is held by a single member LLC that is disregarded for tax
   * purposes. Its credit "is limited to the difference between the taxpayer's
   * regular tax figured with the income of the disregarded entity, and the
   * taxpayer's regular tax figured without" it (ca-3821-inst-2025::sec::c-limitations::b02).
   * Absent: the taxpayer holds the license directly.
   */
  throughDisregardedSmllc?: boolean;
}

/* Line 2: one Schedule K-1's pass-through credit, and the form it fills. */
export interface CaCannabisEquityPassThroughFactValue {
  /* Line A: "the name of the PTE equity licensee from the Schedule K-1 you received". */
  licenseeName: string;
  /* Line B: "the PTE's California Cannabis Business License number that is reported on the statement attached to the Schedule K-1". */
  licenseNumber: string;
  /* Line 2: the credit the statement attached to the K-1 reports, in dollars (cents allowed). */
  credit: number;
  /*
   * Line 3 of this K-1's form: the 2024 FTB 3821 line 6 for the same entity, in
   * dollars. Absent: no carryover from that form.
   */
  carryover?: number;
}

export interface CaCannabisEquityPassThroughFact {
  key: string;
  value: CaCannabisEquityPassThroughFactValue;
}

export const CA_CANNABIS_EQUITY_KEYS = {
  /* The taxpayer's own license: a CaCannabisEquityLicenseeFactValue. */
  licensee: "ca_cannabis_equity.licensee",
  /*
   * Line 3 of the own form: "Enter the credit amount from the 2024 form FTB
   * 3821, line 6" (ca-3821-inst-2025::sec::line-3-credit-carryover-from-prior-year-s::b01).
   * A number; 0 when none.
   */
  carryover: "prior_year.ca_cannabis_equity_credit_carryover",
} as const;

const CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_cannabis_equity_pass_through.";

export const makeCaCannabisEquityPassThroughFactKey = (slug: string): string =>
  `${PASS_THROUGH_PREFIX}${slug}`;

/* The prefix, then a slug with no dot. */
export function isCaCannabisEquityPassThroughFactKey(key: string): boolean {
  const slug = key.slice(PASS_THROUGH_PREFIX.length);
  return key.startsWith(PASS_THROUGH_PREFIX) && slug !== "" && !slug.includes(".");
}

/* Every pass-through credit fact, in the order recorded: the order of the later forms. */
export function getCaCannabisEquityPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaCannabisEquityPassThroughFact[] {
  return facts
    .filter((row) => row.category === CATEGORY && isCaCannabisEquityPassThroughFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as CaCannabisEquityPassThroughFactValue }));
}
