/*
 * Schedule B (Form 8995-A): the taxpayer chooses to aggregate several trades or
 * businesses into one for the W-2 wage and UBIA limits
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13, ::b14). One fact
 * per aggregation, in the order recorded: aggregation 1, 2, ... The taxpayer states
 * the choice and the facts that allow it; no document reports it.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * The factors of b13 item 3; at least two must be met: (a) the same products,
 * property or services, or ones customarily offered together; (b) shared
 * facilities or significant centralized business elements; (c) operated in
 * coordination with, or reliance on, another business in the group.
 */
export type AggregationFactor =
  "same_products_or_services" | "shared_facilities_or_elements" | "operated_in_coordination";

export const AGGREGATION_FACTORS: readonly AggregationFactor[] = [
  "same_products_or_services",
  "shared_facilities_or_elements",
  "operated_in_coordination",
];

export interface QbiAggregationFactValue {
  /* Line 1: what the aggregated trade or business is, in the taxpayer's words. */
  description: string;
  /* b13 item 3: the factors the businesses meet. */
  factors: AggregationFactor[];
  /*
   * b13 item 1: the taxpayer (or a group of persons) owns 50% or more of each
   * business for a majority of the year, the last day included, and every
   * business has the same tax year end.
   */
  commonOwnership: boolean;
  /* Line 2: the aggregation changed from the prior year (a business formed, acquired, disposed of, or ended). */
  changedFromPriorYear: boolean;
  /* Line 2: the explanation, when it changed. */
  changeExplanation?: string;
  /* The fact keys of the trades or businesses in the group: Schedule C businesses, QBI rentals, K-1s. */
  businessKeys: string[];
}

export interface QbiAggregationFact {
  key: string;
  value: QbiAggregationFactValue;
}

const AGGREGATION_CATEGORY = "self_employment";
const AGGREGATION_PREFIX = "qbi_aggregation.";

export function makeQbiAggregationFactKey(slug: string): string {
  return `${AGGREGATION_PREFIX}${slug}`;
}

export function isQbiAggregationFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === AGGREGATION_PREFIX && parts[1] !== "";
}

const isStringList = (value: unknown) =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

function isAggregation(value: unknown): value is QbiAggregationFactValue {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.description === "string" &&
    isStringList(record.factors) &&
    (record.factors as string[]).every((factor) =>
      AGGREGATION_FACTORS.includes(factor as AggregationFactor),
    ) &&
    typeof record.commonOwnership === "boolean" &&
    typeof record.changedFromPriorYear === "boolean" &&
    (record.changeExplanation === undefined || typeof record.changeExplanation === "string") &&
    isStringList(record.businessKeys)
  );
}

/* Every well-formed aggregation fact, in the order recorded: the aggregation numbers. */
export function getQbiAggregationFacts(facts: ReadonlyArray<FactRow>): QbiAggregationFact[] {
  return facts
    .filter((row) => row.category === AGGREGATION_CATEGORY && isQbiAggregationFactKey(row.key))
    .filter((row) => isAggregation(row.value))
    .map((row) => ({ key: row.key, value: row.value as QbiAggregationFactValue }));
}
