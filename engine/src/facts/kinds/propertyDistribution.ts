/*
 * Form 7217: a distribution of property (not only money) from a partnership to
 * the partner, on one date (irs-7217-inst-2025::sec::who-must-file::b01: "a
 * separate Form 7217 for each date during the tax year that you received
 * distributed property subject to section 732"). One fact for each date, key
 * k1.property_distribution.<slug>, category k1, next to the partnership's
 * Schedule K-1 fact it names (k1Key).
 *
 * Every amount is a stated answer from the partnership's statement: box 19
 * code C reports the property, and "the partnership should report the
 * adjusted basis and FMV of each property distributed to you in a statement
 * attached to your Schedule K-1" (irs-1065k1-inst-2025::sec::computation-of-section-737-gain::b02, ::b03).
 * The partner's basis before the distribution is not here: it is the
 * Partner's Basis Worksheet's (federal/passThrough/partnerBasis.ts).
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * What kind of property it is for the section 732(c) allocation: unrealized
 * receivables and inventory items take basis first (irs-pub-541-2025::sec::partner-s-basis-for-distributed::b02,
 * rule 1); every other property after them (::b03, rule 2). A marketable
 * security treated as money under section 731(c) is other property for the
 * allocation (Form 7217 line 3 includes it, irs-7217-inst-2025::sec::line-3::b01)
 * and its fair market value, less any section 731(c)(3)(B) reduction, is
 * line 5b (::line-5b::b01). A security that is
 * not treated as money (the partner contributed it, or an investment
 * partnership distributed it, irs-pub-541-2025::sec::partner-s-gain-or-loss::b02)
 * is "other".
 */
export type DistributedPropertyKind =
  "unrealized_receivable" | "inventory" | "marketable_security" | "other";

/* One row of Part II (irs-7217-inst-2025::sec::part-ii-allocation-of-basis-of::b01 to ::b03). */
export interface DistributedProperty {
  /* Column (a): the description, with the asset class code if any (Pub. 946, Appendix B). */
  description: string;
  kind: DistributedPropertyKind;
  /* Column (b): the partnership's adjusted basis immediately before the distribution, its section 732(d), 734(b) and 743(b) adjustments included. */
  partnershipBasis: number;
  /* Column (d): the fair market value. */
  fairMarketValue: number;
  /*
   * A marketable security treated as money only: the reduction amount of
   * section 731(c)(3)(B) that the partnership's statement gives with code A
   * ("The FMVs of the marketable securities when distributed minus the
   * reduction amount (if any)", irs-1065k1-inst-2025::sec::box-19-distributions::b01).
   * Line 5b takes the value less it; column (d) keeps the full value. Absent means none.
   */
  section731cReduction?: number;
  /* Column (c)(i): column (b) includes a section 732(d) special basis adjustment (elected or mandatory). */
  section732dAdjustment?: boolean;
  /* Column (c)(iii): column (b) includes a section 734(b) adjustment. */
  section734bAdjustment?: boolean;
  /* Column (c)(iv): column (b) includes the partner's own section 743(b) adjustment. */
  section743bAdjustment?: boolean;
}

export interface PropertyDistributionFactValue {
  /* The Schedule K-1 (Form 1065) fact of the distributing partnership: its name and EIN head the form. */
  k1Key: string;
  /* The date the property was distributed, YYYY-MM-DD. */
  date: string;
  /* Line 1: the distribution was in complete liquidation of the partner's interest. */
  completeLiquidation: boolean;
  /* Line 2: part of the distribution was treated as a sale or exchange under section 751(b). */
  section751bSale: boolean;
  /*
   * Line 5a: money received or deemed received in this distribution, deemed
   * distributions under section 752(b) included, marketable securities not
   * (irs-7217-inst-2025::sec::line-5a::b01, ::instructions-for-form-7217-12-2024-catalog-number-94871v::b02).
   * Absent means none.
   */
  money?: number;
  /*
   * Money the partnership distributed to the partner earlier in 2025, after
   * any earlier Form 7217 of the same partnership and before this date: box
   * 19 code A cash that was not an advance or draw against the share of
   * income, and deemed distributions under section 752(b) of those days. It
   * comes off the basis before line 4, which is the basis "immediately before
   * the distribution" (irs-7217-inst-2025::sec::line-4::b01; 26 U.S.C. 731(a),
   * 733); advances and draws count at year end (26 CFR 1.731-1(a)(1)(ii)).
   * Recorded only when there was such money; absent means none.
   */
  moneyBefore?: number;
  /*
   * Gain recognized under section 737 because of this distribution; line 9
   * includes it (irs-7217-inst-2025::sec::line-9::b01). Absent means none.
   */
  section737Gain?: number;
  /* Part II: every property distributed on the date, money not included. */
  properties: DistributedProperty[];
}

export interface PropertyDistributionFact {
  key: string;
  value: PropertyDistributionFactValue;
}

const DISTRIBUTION_CATEGORY = "k1";
const DISTRIBUTION_PREFIX = "k1.property_distribution.";

export function makePropertyDistributionFactKey(slug: string): string {
  return `${DISTRIBUTION_PREFIX}${slug}`;
}

export function isPropertyDistributionFactKey(key: string): boolean {
  return key.startsWith(DISTRIBUTION_PREFIX) && key.length > DISTRIBUTION_PREFIX.length;
}

const KINDS: ReadonlyArray<DistributedPropertyKind> = [
  "unrealized_receivable",
  "inventory",
  "marketable_security",
  "other",
];

const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isOptionalAmount = (value: unknown): boolean => value === undefined || isAmount(value);
const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

const DATE_PART_LENGTHS = [4, 2, 2];

/* YYYY-MM-DD, checked part by part. */
function isDateText(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const parts = value.split("-");
  return (
    parts.length === DATE_PART_LENGTHS.length &&
    parts.every((part, index) => part.length === DATE_PART_LENGTHS[index]) &&
    parts.every((part) => Number.isInteger(Number(part)))
  );
}

function isProperty(value: unknown): value is DistributedProperty {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.description === "string" &&
    KINDS.includes(row.kind as DistributedPropertyKind) &&
    isAmount(row.partnershipBasis) &&
    isAmount(row.fairMarketValue) &&
    isOptionalAmount(row.section731cReduction) &&
    isOptionalBoolean(row.section732dAdjustment) &&
    isOptionalBoolean(row.section734bAdjustment) &&
    isOptionalBoolean(row.section743bAdjustment)
  );
}

function isDistribution(value: unknown): value is PropertyDistributionFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fact = value as Record<string, unknown>;
  return (
    typeof fact.k1Key === "string" &&
    isDateText(fact.date) &&
    typeof fact.completeLiquidation === "boolean" &&
    typeof fact.section751bSale === "boolean" &&
    isOptionalAmount(fact.money) &&
    isOptionalAmount(fact.moneyBefore) &&
    isOptionalAmount(fact.section737Gain) &&
    Array.isArray(fact.properties) &&
    fact.properties.length > 0 &&
    fact.properties.every(isProperty)
  );
}

/*
 * Every distribution fact whose fields have their types, in date order (the
 * order of the Forms 7217, and the order each one reduces the partner's basis
 * for the next); a malformed one is listed.
 */
export function readPropertyDistributionFacts(facts: ReadonlyArray<FactRow>): {
  distributions: PropertyDistributionFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === DISTRIBUTION_CATEGORY && isPropertyDistributionFactKey(row.key),
  );
  const distributions = rows
    .filter((row) => isDistribution(row.value))
    .map((row) => ({ key: row.key, value: row.value as PropertyDistributionFactValue }))
    .sort((first, second) => first.value.date.localeCompare(second.value.date));
  return {
    distributions,
    malformedKeys: rows.filter((row) => !isDistribution(row.value)).map((row) => row.key),
  };
}
