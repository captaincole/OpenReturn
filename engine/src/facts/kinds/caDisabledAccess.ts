/*
 * FTB 3548, the California disabled access credit of an eligible small
 * business: 50% of the eligible access expenditures up to $250
 * (ca-3548-form-2025::sec::b-description::b01).
 *
 * The expenditures and the eligible small business test are the federal
 * disabled access facts (disabledAccess.ts): the same expenditures, the same
 * test (ca-3548-form-2025::sec::e-definitions::b01), stated once. This kind
 * holds what only California asks:
 * - one fact per entity that passed a California credit through on a Schedule
 *   K-1 (100S, 541, 565 or 568) (line 5). The California K-1 itself is not in
 *   the engine: the credit is stated as the K-1 prints it;
 * - last year's carryover (line 7), from the 2024 FTB 3548 line 10;
 * - whether the taxpayer's own business is a disregarded single member LLC,
 *   whose credit has its own limit (ca-3548-form-2025::sec::f-limitations::b02).
 */

type FactRow = { key: string; value: unknown; category: string };

/* Line 5: one entity's pass-through credit (ca-3548-form-2025::sec::line-5-pass-through-disabled-access-credit::b01). */
export interface CaDisabledAccessPassThroughFactValue {
  /* The entity's name, for the schedule the line asks for. */
  entityName: string;
  /* The entity's identification number (California corporation number, Secretary of State file number or FEIN). */
  entityId: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
  /* The credit came through a disregarded single member LLC (ca-3548-form-2025::sec::f-limitations::b02). */
  throughDisregardedSmllc?: boolean;
}

export interface CaDisabledAccessPassThroughFact {
  key: string;
  value: CaDisabledAccessPassThroughFactValue;
}

export const CA_DISABLED_ACCESS_KEYS = {
  /*
   * Line 7: "Credit carryover from prior year" (the form), the 2024 FTB 3548
   * line 10. A number; 0 when none. The credit carries over "until exhausted"
   * (ca-3548-form-2025::sec::h-carryover::b01).
   */
  carryover: "prior_year.ca_disabled_access_credit_carryover",
  /*
   * A boolean: the taxpayer's own business that paid the expenditures is a
   * disregarded single member LLC. Its credit "that can be utilized is limited
   * to the difference between the taxpayer's regular tax figured with the
   * income of the disregarded entity, and the taxpayer's regular tax figured
   * without" it (ca-3548-form-2025::sec::f-limitations::b02). Absent: the
   * taxpayer runs the business directly.
   */
  ownBusinessDisregardedSmllc: "ca_disabled_access.own_business_disregarded_smllc",
} as const;

const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_disabled_access_pass_through.";

export function makeCaDisabledAccessPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

export function isCaDisabledAccessPassThroughFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PASS_THROUGH_PREFIX && parts[1] !== "";
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaDisabledAccessPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaDisabledAccessPassThroughFact[] {
  return facts
    .filter(
      (row) =>
        row.category === PASS_THROUGH_CATEGORY && isCaDisabledAccessPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaDisabledAccessPassThroughFactValue }));
}
