/*
 * FTB 3831, the California Homeless Hiring Tax Credit: $2,500 to $10,000 for
 * each eligible individual a qualified taxpayer employs, by the hours the
 * individual worked in the year, at most $30,000 a year
 * (ca-3831-form-2025::sec::homeless-hiring-tax-credit::b01, ::credit-amount::b01).
 * It is for taxable years that begin from January 1, 2022, and before January
 * 1, 2027.
 *
 * No document comes with it: the employer keeps the HHTC certificate of each
 * individual and the FTB's tentative credit reservation, and shows the
 * certificate "to the Franchise Tax Board (FTB) upon request"
 * (::page-2-ftb-3831-instructions::b01); Worksheet 1 is "Keep for your
 * records". The taxpayer states:
 * - the business that employs the eligible individuals, with each individual's
 *   name, hours worked in 2025 and whether the FTB reserved a credit for them
 *   (Question A, line 1, Worksheet 1);
 * - one fact per entity that passed a credit through on a Schedule K-1 (100S,
 *   541, 565 or 568) (line 2): the credit as the California K-1 reports it.
 *   The entity is the qualified taxpayer that reduces its own wage deduction
 *   (R&TC 17053.80(b)(8), (f)), which reaches the owner through the California
 *   K-1 column (c) adjustment;
 * - last year's carryover (line 3), from the 2024 FTB 3831 line 6.
 */

type FactRow = { key: string; value: unknown; category: string };

/* One row of Worksheet 1: an eligible individual the business employed in 2025. */
export interface CaHomelessHiringIndividual {
  /* Column (a): the individual's name. */
  name: string;
  /* Column (b): "Actual Hours Worked (in the taxable year)". */
  hoursWorked: number;
  /*
   * The FTB approved a tentative credit reservation for this individual: "If
   * you do not have a tentative credit reservation for an eligible individual,
   * you cannot claim the credit for that individual" (::line-1::b01).
   */
  tentativeCreditReservation: boolean;
  /*
   * Hourly wage paid to this individual in 2025. Under R&TC 17053.80(b)(3)(B)
   * and ::page-2-ftb-3831-instructions::b01, wages must be at least 120% of
   * California's minimum wage ($19.80/hr in 2025 at the $16.50 minimum wage).
   * Absent: assumed to meet the wage floor.
   */
  hourlyWage?: number;
  /*
   * Whether wages paid to this individual are subject to withholding under
   * Division 6 (commencing with Section 13000) of the Unemployment Insurance
   * Code (R&TC 17053.80(b)(3)(A), (b)(8)). Absent: assumed subject to UIC
   * withholding.
   */
  wagesSubjectToUicWithholding?: boolean;
  /*
   * Whether the individual was issued an HHTC certificate
   * (R&TC 17053.80(b)(4)(B); ::c-eligible-individual::b01). Absent: assumed
   * certified.
   */
  hasHhtcCertificate?: boolean;
  /*
   * HHTC certificate issuance date (YYYY-MM-DD). A certificate expires one
   * year after issuance (R&TC 17053.80(c)(4); ::d-hhtc-certificate::b01).
   * Absent: assumed unexpired for the stated hours.
   */
  certificateIssuedDate?: string;
  /*
   * Hours worked in 2025 before the HHTC certificate's one-year expiration
   * (when a 2024 certificate expired mid-2025 without a new certificate).
   * Absent: all hoursWorked are used unless a 2024 certificate expired in 2025.
   */
  hoursWorkedWhileCertified?: number;
}

/*
 * Where the federal return deducted the individuals' wages, the deduction the
 * credit reduces: "The qualified taxpayer must reduce any wage deduction
 * claimed on their income tax returns by the amount of the HHTC allowed"
 * (::f-limitations::b01). A business on Schedule C or a farm on Schedule F.
 */
export type CaHomelessHiringWagesDeductedOn = "schedule_c" | "schedule_f";

/* The business that employs the eligible individuals: a sole proprietorship of the taxpayer or the spouse. */
export interface CaHomelessHiringBusinessFactValue {
  owner: "taxpayer" | "spouse";
  wagesDeductedOn: CaHomelessHiringWagesDeductedOn;
  /*
   * The business is a disregarded single member LLC: the credit's use is then
   * limited to the tax on its income (::f-limitations::b02), which the engine
   * does not figure. Absent: run directly.
   */
  throughDisregardedSmllc?: boolean;
  /*
   * Whether the employer paid wages at least 120% of California minimum wage
   * ($19.80/hr in 2025; R&TC 17053.80(b)(3)(B)). Absent: assumed qualified.
   */
  paysAtLeast120PercentMinimumWage?: boolean;
  /*
   * Whether the employer paid wages subject to Division 6 Unemployment
   * Insurance Code withholding (R&TC 17053.80(b)(3)(A), (b)(8)). Absent:
   * assumed qualified.
   */
  wagesSubjectToUicWithholding?: boolean;
  /* Worksheet 1: each eligible individual, in the order to list them. */
  eligibleIndividuals: CaHomelessHiringIndividual[];
}

/* Line 2: one entity's pass-through credit (ca-3831-form-2025::sec::line-2::b01). */
export interface CaHomelessHiringPassThroughFactValue {
  /* The entity's name. */
  entityName: string;
  /* The entity's FEIN, as the Schedule K-1 prints it. */
  entityId: string;
  /* The entity's California Secretary of State file number, when the K-1 prints one. */
  entitySosFileNumber?: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
  /* The credit came through a disregarded single member LLC (::f-limitations::b02). */
  throughDisregardedSmllc?: boolean;
  /*
   * Whether the taxpayer does not materially participate in the entity.
   * California passive activity credits under R&TC 17561(b) and FTB 3801-CR
   * Section C are limited strictly to codes 172, 183, 185, and former
   * section 17053.7, so HHTC (code 244) is not limited by FTB 3801-CR.
   */
  fromPassiveActivity?: boolean;
}

export interface CaHomelessHiringPassThroughFact {
  key: string;
  value: CaHomelessHiringPassThroughFactValue;
}

export const CA_HOMELESS_HIRING_KEYS = {
  /* A CaHomelessHiringBusinessFactValue. */
  business: "ca_homeless_hiring.business",
  /*
   * Line 3: "Enter the credit amount from the 2024 form FTB 3831, line 6"
   * (ca-3831-form-2025::sec::line-3::b01). A number; 0 when none. The credit
   * carries over "for three years or until the credit is exhausted"
   * (::h-carryover::b01): a carryover still within it.
   */
  carryover: "prior_year.ca_homeless_hiring_credit_carryover",
} as const;

const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_homeless_hiring_pass_through.";

export function makeCaHomelessHiringPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

export function isCaHomelessHiringPassThroughFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PASS_THROUGH_PREFIX && parts[1] !== "";
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaHomelessHiringPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaHomelessHiringPassThroughFact[] {
  return facts
    .filter(
      (row) =>
        row.category === PASS_THROUGH_CATEGORY && isCaHomelessHiringPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaHomelessHiringPassThroughFactValue }));
}
