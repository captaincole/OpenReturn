/*
 * FTB 3503, the natural heritage preservation credit: 55% of the fair market
 * value of a contribution of property that the Wildlife Conservation Board
 * (WCB) approved for acceptance (ca-3503-form-2025::sec::general-information::b01).
 * The WCB sends a certificate; the taxpayer keeps it and states its six
 * entries ("Enter the following information from the certificate you
 * received from the WCB", ca-3503-form-2025::sec::specific-line-instructions::b01).
 * The certificate is a letter, not an FTB form, so it is a stated answer.
 *
 * Three inputs: one fact per contribution (Part I and line 1), one fact per
 * entity that passed a credit through on a Schedule K-1 (100S, 541, 565 or
 * 568) (line 3), and last year's carryover (line 5). The California K-1 itself
 * is not in the engine: the credit is stated as the K-1 prints it.
 */

type FactRow = { key: string; value: unknown; category: string };

/* Part I, from the WCB certificate, and the federal deduction of the same property. */
export interface CaNaturalHeritageContributionFactValue {
  /* "Donor's name as shown on certificate". */
  donorName: string;
  /* "Type of donated property", as the certificate names it (fee title, conservation easement). */
  propertyType: string;
  /* "Date donation was accepted": MM/DD/YYYY. */
  acceptedDate: string;
  /* The "Approved fair market value amount" on the certificate. */
  fairMarketValue: number;
  projectName: string;
  /* "WCB ID #". */
  wcbId: string;
  /*
   * The key of the noncash gift fact (charitable.noncash_gift.<slug>) that
   * deducts the same property on the federal Schedule A, or null when the
   * property is not deducted on the federal return. California allows no
   * deduction for it: "This credit is in lieu of any other state tax credit
   * or deduction that the taxpayer would otherwise be allowed for the
   * contributed property" (ca-3503-form-2025::sec::d-limitations::b03), so
   * Schedule CA (540) line 12 column B takes the federal deduction back out.
   */
  federalGiftFactKey: string | null;
  /*
   * The contribution was made through a single member LLC that California
   * disregards. The credit's use is then limited to the tax on that LLC's
   * income (ca-3503-form-2025::sec::d-limitations::b02), which the engine does
   * not figure. Absent: the taxpayer made it directly.
   */
  throughDisregardedEntity?: boolean;
}

/* Line 3: one entity's pass-through credit (ca-3503-form-2025::sec::part-ii-available-credit::b01). */
export interface CaNaturalHeritagePassThroughFactValue {
  /* The entity's name, for the schedule the line asks for. */
  entityName: string;
  /* The entity's identification number. */
  entityId: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
  /* The credit came through a disregarded single member LLC (the same limit as above). */
  throughDisregardedEntity?: boolean;
}

export interface CaNaturalHeritageFact<T> {
  key: string;
  value: T;
}

export const CA_NATURAL_HERITAGE_KEYS = {
  /*
   * Line 5: "Enter the carryover amount from your 2024 form FTB 3503"
   * (ca-3503-form-2025::sec::line-5::b01), its line 8. A number; 0 when none.
   */
  carryover: "prior_year.ca_natural_heritage_credit_carryover",
} as const;

const CONTRIBUTION_CATEGORY = "charitable";
const CONTRIBUTION_PREFIX = "ca_natural_heritage_contribution.";
const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_natural_heritage_pass_through.";

export function makeCaNaturalHeritageContributionFactKey(slug: string): string {
  return `${CONTRIBUTION_PREFIX}${slug}`;
}

export function makeCaNaturalHeritagePassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

const hasPrefix = (key: string, prefix: string) => {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === prefix && parts[1] !== "";
};

export const isCaNaturalHeritageContributionFactKey = (key: string): boolean =>
  hasPrefix(key, CONTRIBUTION_PREFIX);

export const isCaNaturalHeritagePassThroughFactKey = (key: string): boolean =>
  hasPrefix(key, PASS_THROUGH_PREFIX);

/* Every contribution fact, in the order recorded. */
export function getCaNaturalHeritageContributionFacts(
  facts: ReadonlyArray<FactRow>,
): CaNaturalHeritageFact<CaNaturalHeritageContributionFactValue>[] {
  return facts
    .filter(
      (row) =>
        row.category === CONTRIBUTION_CATEGORY && isCaNaturalHeritageContributionFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaNaturalHeritageContributionFactValue }));
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaNaturalHeritagePassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaNaturalHeritageFact<CaNaturalHeritagePassThroughFactValue>[] {
  return facts
    .filter(
      (row) =>
        row.category === PASS_THROUGH_CATEGORY && isCaNaturalHeritagePassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaNaturalHeritagePassThroughFactValue }));
}
