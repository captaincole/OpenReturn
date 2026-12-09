/*
 * Schedule B (Form 8995-A): an aggregation of trades or businesses, stated by the
 * taxpayer (facts/kinds/qbiAggregation.ts). The requirements are those of
 * irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13: common ownership
 * and tax year (item 1), no SSTB (item 2), two of three factors (item 3).
 */

import type { AggregationFactor, QbiAggregationFact } from "../../facts/index.js";
import { sum } from "../../money.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";

/* Line 3 has three rows, A to C. */
export const SCHEDULE_B_ROWS = ["a", "b", "c"] as const;
export type ScheduleBRow = (typeof SCHEDULE_B_ROWS)[number];

/* Lines 1 and 2 each have three printed rows. */
export const TEXT_ROWS = 3;
/* About as many characters as one row of lines 1 and 2 holds at the form's text size. */
export const ROW_WIDTH = 110;

/* b13 item 3: "at least two of the following factors". */
const FACTORS_NEEDED = 2;

/* Every aggregation names at least two trades or businesses. */
const MEMBERS_NEEDED = 2;

const FACTOR_WORDS: Record<AggregationFactor, string> = {
  same_products_or_services:
    "they provide products, property, or services that are the same or customarily offered together",
  shared_facilities_or_elements:
    "they share facilities or significant centralized business elements",
  operated_in_coordination:
    "they are operated in coordination with, or reliance upon, one or more businesses in the group",
};

/*
 * Line 1: the description, then the factors met (Regulations section 1.199A-4,
 * which the line names), then the ownership requirement.
 */
export function line1Text(aggregation: QbiAggregationFact["value"]): string {
  const factors = [...new Set(aggregation.factors)].map((factor) => FACTOR_WORDS[factor]);
  return [
    aggregation.description.trim(),
    `Factors met (Regulations section 1.199A-4(b)(1)(v)): ${factors.join("; ")}.`,
    "The same person or group owns 50% or more of each business for a majority of the year, including the last day, and all use the same tax year.",
  ].join(" ");
}

/*
 * The text in rows of at most `width` characters, a word never split; the words
 * that do not fit the rows go on the last row. Rows with no text are "".
 */
export function wrapIntoRows(text: string, width: number, rows: number): string[] {
  const words = text.split(" ").filter((word) => word !== "");
  const out: string[] = [];
  let current: string[] = [];
  for (const word of words) {
    const fits = [...current, word].join(" ").length <= width;
    if (fits || current.length === 0 || out.length === rows - 1) {
      current.push(word);
      continue;
    }
    out.push(current.join(" "));
    current = [word];
  }
  if (current.length > 0) out.push(current.join(" "));
  while (out.length < rows) out.push("");
  return out;
}

/*
 * Why the stated aggregation cannot be reported as stated, or undefined. "waiting"
 * while a member's specified-service answer is open.
 */
export function aggregationProblem(
  aggregation: QbiAggregationFact["value"],
  members: readonly QbiBusiness[],
): string | "waiting" | undefined {
  const keys = aggregation.businessKeys;
  if (members.length < keys.length) {
    return "The aggregation names a trade or business that is not a QBI trade or business on this return.";
  }
  if (new Set(keys).size < keys.length) {
    return "The aggregation lists the same trade or business more than once; each trade or business may appear once (26 CFR 1.199A-2(b)(5)).";
  }
  if (keys.length < MEMBERS_NEEDED) return "An aggregation needs two or more trades or businesses.";
  if (members.some((member) => member.specifiedService === true)) {
    return "None of the trades or businesses in an aggregation can be an SSTB (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13, item 2).";
  }
  if (new Set(aggregation.factors).size < FACTORS_NEEDED) {
    return "An aggregation must meet at least two of the three factors (::b13, item 3).";
  }
  if (!aggregation.commonOwnership) {
    return "An aggregation needs 50% or more common ownership of each business for a majority of the year and the same tax year end (::b13, item 1).";
  }
  if (keys.length > SCHEDULE_B_ROWS.length) {
    return "The aggregation has more than three trades or businesses; line 3 has three rows and a continuation statement is not modeled.";
  }
  return members.some((member) => member.specifiedService === undefined) ? "waiting" : undefined;
}

/* The members of an aggregation among the QBI businesses, in the order the aggregation names them. */
export function aggregationMembers(
  aggregation: QbiAggregationFact["value"],
  businesses: readonly QbiBusiness[] | undefined,
): QbiBusiness[] {
  return aggregation.businessKeys
    .map((key) => businesses?.find((business) => business.factKey === key))
    .filter((business): business is QbiBusiness => business !== undefined);
}

/* Line 4: the column totals, once every row has its amount. */
export function columnTotal(amounts: ReadonlyArray<number | undefined>): number | undefined {
  return amounts.some((amount) => amount === undefined) ? undefined : sum(...amounts);
}
