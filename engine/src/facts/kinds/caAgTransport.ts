/*
 * FTB 3547, the donated agricultural products transportation credit: 50% of
 * the costs of transporting agricultural products donated to a nonprofit
 * charitable organization (ca-3547-form-2025::sec::b-description::b01), for a
 * taxpayer "engaged in the business of processing, distributing, or selling
 * agricultural products" (::c-qualifications::b01). The donee gives the
 * taxpayer a certificate, which the taxpayer keeps (::c-qualifications::b01),
 * so no document comes with it: the taxpayer states the costs from the trip
 * records and the certificate.
 *
 * Three inputs: the taxpayer's own transportation costs (line 1), one fact per
 * entity that passed a credit through on a Schedule K-1 (100S, 541, 565 or
 * 568) (line 3), and last year's carryover (line 5). The California K-1
 * itself is not in the engine: the credit is stated as the K-1 prints it.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * "You may determine eligible transportation costs in either of the following
 * ways: $.14 (fourteen cents) per mile; The actual transportation expenses"
 * (ca-3547-form-2025::sec::d-definitions::b01).
 */
export type CaAgTransportMethod = "mileage" | "actual";

/*
 * Where the federal return deducted the same costs: "Any deduction allowed for
 * these same costs must be reduced by the amount of credit figured"
 * (ca-3547-form-2025::sec::d-definitions::b04). A business expense on
 * Schedule C or Schedule F, or no deduction at all.
 */
export type CaAgTransportDeductedOn = "schedule_c" | "schedule_f" | "not_deducted";

/* Line 1 (ca-3547-form-2025::sec::line-1::b01). */
export interface CaAgTransportCostsFactValue {
  method: CaAgTransportMethod;
  /*
   * Mileage method: "the total miles connected with transporting the donated
   * agricultural product" (::line-1::b01), the taxpayer's share when the trips
   * were shared. 0 when none.
   */
  miles?: number;
  /*
   * Actual method: the transportation costs paid or incurred, with parking
   * fees and tolls, without depreciation and insurance (::d-definitions::b01);
   * the taxpayer's share "in proportion to their respective share of the
   * expenses paid or incurred" (::line-1::b01).
   */
  actualCosts?: number;
  deductedOn: CaAgTransportDeductedOn;
  /*
   * The costs were paid by a single member LLC that is disregarded for tax
   * purposes. The credit's use is then limited to the tax on that LLC's income
   * (::d-definitions::b03), which the engine does not figure. Absent: the
   * taxpayer paid them directly.
   */
  throughDisregardedSmllc?: boolean;
}

/* Line 3: one entity's pass-through credit (ca-3547-form-2025::sec::line-3-pass-through-donated-agricultural-products-transportation::b01). */
export interface CaAgTransportPassThroughFactValue {
  /* The entity's name, for the schedule the line asks for. */
  entityName: string;
  /* The entity's identification number. */
  entityId: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
}

export interface CaAgTransportPassThroughFact {
  key: string;
  value: CaAgTransportPassThroughFactValue;
}

export const CA_AG_TRANSPORT_KEYS = {
  /* Line 1: a CaAgTransportCostsFactValue. */
  costs: "ca_ag_transport.costs",
  /* Line 5: the 2024 FTB 3547 line 8, "Credit carryover from a prior year" (the form). A number; 0 when none. */
  carryover: "prior_year.ca_ag_transport_credit_carryover",
} as const;

const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_ag_transport_pass_through.";

export function makeCaAgTransportPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

export function isCaAgTransportPassThroughFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PASS_THROUGH_PREFIX && parts[1] !== "";
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaAgTransportPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaAgTransportPassThroughFact[] {
  return facts
    .filter(
      (row) => row.category === PASS_THROUGH_CATEGORY && isCaAgTransportPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaAgTransportPassThroughFactValue }));
}
