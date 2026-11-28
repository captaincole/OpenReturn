/*
 * Form 8906: the distilled spirits credit of the taxpayer's own business
 * (irs-8906-form-2025::sec::purpose-of-form::b01). One fact per Schedule C
 * business that bought or stored bottled distilled spirits in 2025, from the
 * business's purchase and warehouse records. No information return reports
 * them: the owner states them. Line 1 adds the cases of every fact on the
 * return.
 *
 * A credit from a partnership or S corporation is not a fact of this kind: it
 * is the K-1's box 15 or box 13 code AL (federal/passThrough), which Form 3800
 * line 1n and Form 8906 line 4 read.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Who the business is for line 1 (irs-8906-form-2025::sec::specific-instructions::b01):
 * - "eligible_wholesaler": it holds a permit under the Federal Alcohol
 *   Administration Act as a wholesaler of distilled spirits. Its lots are the
 *   spirits bottled in the United States that it bought in 2025 directly from
 *   the bottler.
 * - "section_5005": it is not an eligible wholesaler but is subject to section
 *   5005 (a distiller or importer liable for the excise tax). Its lots are the
 *   bottled spirits stored in a warehouse operated by or for a state or a
 *   political subdivision, or an agency of either, whose title has not passed
 *   on an unconditional sale basis.
 * A business that is neither has no credit and no fact.
 */
export type DistilledSpiritsClaimant = "eligible_wholesaler" | "section_5005";

/* A lot of standard cases: twelve 80-proof 750-milliliter bottles each. */
export interface StandardCasesLot {
  description: string;
  standardCases: number;
}

/*
 * Any other lot, as the bottles are labeled: the number of bottles, the size
 * of each in milliliters and the stated proof. Line 1 turns it into cases:
 * liters divided by 9, times the proof over 80 (specific-instructions::b01).
 */
export interface BottlesLot {
  description: string;
  bottles: number;
  bottleMilliliters: number;
  proof: number;
}

export type DistilledSpiritsLot = StandardCasesLot | BottlesLot;

export interface DistilledSpiritsFactValue {
  /* The Schedule C business (`business.<id>`) that bought or stored the spirits. */
  businessKey: string;
  claimant: DistilledSpiritsClaimant;
  /* Only the lots that line 1 counts for the claimant, at least one. */
  lots: DistilledSpiritsLot[];
}

export interface DistilledSpiritsFact {
  key: string;
  value: DistilledSpiritsFactValue;
}

const DISTILLED_SPIRITS_CATEGORY = "self_employment";
const DISTILLED_SPIRITS_PREFIX = "distilled_spirits.";

/* The slug names the business's records ("wholesale-2025"); the fact's businessKey names the business. */
export function makeDistilledSpiritsFactKey(slug: string): string {
  return `${DISTILLED_SPIRITS_PREFIX}${slug}`;
}

export function isDistilledSpiritsFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === DISTILLED_SPIRITS_PREFIX && parts[1] !== "";
}

const CLAIMANTS: ReadonlyArray<DistilledSpiritsClaimant> = ["eligible_wholesaler", "section_5005"];

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isPositive = (value: unknown): value is number => isCount(value) && value > 0;

export const isStandardCasesLot = (lot: DistilledSpiritsLot): lot is StandardCasesLot =>
  "standardCases" in lot;

/* A lot is one shape or the other, never both. */
function isLot(value: unknown): value is DistilledSpiritsLot {
  if (typeof value !== "object" || value === null) return false;
  const lot = value as Record<string, unknown>;
  if (typeof lot.description !== "string") return false;
  if ("standardCases" in lot) {
    return isCount(lot.standardCases) && !("bottles" in lot) && !("proof" in lot);
  }
  return isCount(lot.bottles) && isPositive(lot.bottleMilliliters) && isPositive(lot.proof);
}

function isDistilledSpirits(value: unknown): value is DistilledSpiritsFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fact = value as Record<string, unknown>;
  return (
    typeof fact.businessKey === "string" &&
    CLAIMANTS.includes(fact.claimant as DistilledSpiritsClaimant) &&
    Array.isArray(fact.lots) &&
    fact.lots.length > 0 &&
    fact.lots.every(isLot)
  );
}

/* Every distilled spirits fact, in the order recorded; a malformed one is left out and listed. */
export function readDistilledSpiritsFacts(facts: ReadonlyArray<FactRow>): {
  spirits: DistilledSpiritsFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === DISTILLED_SPIRITS_CATEGORY && isDistilledSpiritsFactKey(row.key),
  );
  return {
    spirits: rows
      .filter((row) => isDistilledSpirits(row.value))
      .map((row) => ({ key: row.key, value: row.value as DistilledSpiritsFactValue })),
    malformedKeys: rows.filter((row) => !isDistilledSpirits(row.value)).map((row) => row.key),
  };
}
