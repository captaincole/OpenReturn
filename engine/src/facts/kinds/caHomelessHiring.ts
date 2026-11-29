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
 *   541, 565 or 568) (line 2). The California K-1 itself is not in the
 *   engine: the credit is stated as the K-1 prints it;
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
   * The taxpayer does not materially participate in the entity: the credit is
   * a passive activity credit, which FTB 3801-CR limits. The engine does not
   * take code 244 there. Absent: not passive.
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
