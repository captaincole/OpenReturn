/*
 * Form 8990: the taxpayer's answers about the limit on business interest
 * expense (section 163(j)) that no document prints. One fact per return, the
 * taxpayer's own statement. The K-1 amounts (excess business interest expense,
 * excess taxable income, excess business interest income) come from the K-1
 * facts; a partnership's excess business interest expense carried from last
 * year is an answer here (partnershipCarryforwards), named by the K-1's fact key.
 */

import { sum } from "../../money.js";

type FactRow = { key: string; value: unknown; category: string };

/* One amount that belongs to one Schedule C business, named by its fact key. */
export interface BusinessInterestPart {
  businessKey: string;
  amount: number;
}

export interface BusinessInterestLimitFactValue {
  /*
   * The average annual gross receipts of the 3 prior tax years: line 4 of the
   * Average Annual Gross Receipts Worksheet Per Section 448(c), with the
   * receipts of related entities under the aggregation rules and the share of
   * each partnership's and S corporation's gross receipts
   * (irs-8990-inst-2025::sec::who-must-file::b07, ::b08). Not wages.
   */
  averageAnnualGrossReceipts?: number;
  /* A tax shelter as section 448(d)(3) defines it (irs-8990-inst-2025::sec::who-must-file::b06). */
  taxShelter?: boolean;
  /*
   * The activities, by fact key, that are excepted trades or businesses: a
   * Schedule C business, a Schedule E rental, a Schedule F farm or a Form 4835
   * farm rental that is an electing real property or farming business, or a
   * regulated utility (usc-26-2025::sec::s163::j-7-A; irs-8990-inst-2025::sec::who-must-file::b02).
   * Their interest is not business interest and their income is not in ATI
   * (::who-must-file::b16). Absent: none.
   */
  exceptedBusinessKeys?: string[];
  /* Line 2: last year's Form 8990 line 31 (irs-8990-inst-2025::sec::line-2::b01). Absent: none. */
  priorYearCarryforward?: number;
  /*
   * The activity, by fact key, whose other interest line takes the
   * carryforward once it is allowed: Schedule C line 16b, Schedule E line 13,
   * Schedule F line 21b or Form 4835 line 19b. The trade or business the
   * interest came from (federal/8990/DECISIONS.md, 8990-3).
   */
  carryforwardBusinessKey?: string;
  /*
   * Line 4: the floor plan financing interest in a business's line 16b, interest
   * on debt that finances motor vehicles, trailers or campers held for sale or
   * lease and secured by them (irs-8990-inst-2025::sec::who-must-file::b19). Absent: none.
   */
  floorPlanInterest?: BusinessInterestPart[];
  /*
   * Line 23: business interest income in a business's line 6 other income,
   * interest properly allocable to the trade or business, not investment
   * income (irs-8990-inst-2025::sec::who-must-file::b16). Absent: none.
   */
  businessInterestIncome?: BusinessInterestPart[];
  /*
   * True: every Schedule E rental, Schedule F farm and Form 4835 farm rental on
   * the return is outside the limit: not a trade or business
   * (irs-1040se-inst-2025::sec::lines-12-and-13::b02), or an electing real
   * property or farming business (irs-8990-inst-2025::sec::special-rules::b01).
   * False: each one is under the limit unless its fact says it is not a trade
   * or business (a rental's tradeOrBusiness) or exceptedBusinessKeys names it.
   * Asked only of a taxpayer subject to the limit with a rental or a farm.
   */
  rentalsAndFarmsOutsideLimit?: boolean;
  /*
   * Every partnership and S corporation on the return is subject to section
   * 163(j) itself. False: the owner's share of an exempt entity's items goes on
   * line 13 (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b09).
   * Asked only of a taxpayer subject to the limit with a business K-1.
   */
  passThroughsSubjectToLimit?: boolean;
  /*
   * Each partnership's excess business interest expense not yet treated as
   * paid: last year's Schedule A line 43 column (i), this year's column (d)
   * (irs-8990-inst-2025::sec::part-i::b02), by the K-1's fact key. Absent: none.
   */
  partnershipCarryforwards?: PartnershipCarryforward[];
}

/* One partnership's carried excess business interest expense, named by its K-1 fact key. */
export interface PartnershipCarryforward {
  k1Key: string;
  amount: number;
  /*
   * The partnership is an exempt entity this year (not subject to section
   * 163(j), a small business partnership for one): all of the carried amount
   * is treated as paid this year (irs-8990-inst-2025::sec::part-i::b03;
   * cfr-26-2025::sec::s1.163(j)-6::m-3). Asked only when the K-1 prints no
   * section 163(j) amount this year (law audit 8990-F7).
   */
  partnershipExempt?: boolean;
}

export const BUSINESS_INTEREST_LIMIT_KEY = "business_interest.limit";
const BUSINESS_INTEREST_CATEGORY = "other";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

/* A list of amounts, each named by the field `name` holds. */
const isParts = (value: unknown, name: "businessKey" | "k1Key"): boolean =>
  value === undefined ||
  (Array.isArray(value) &&
    value.every(
      (part) =>
        isRecord(part) &&
        typeof part[name] === "string" &&
        typeof part.amount === "number" &&
        Number.isFinite(part.amount) &&
        part.amount >= 0,
    ));

function isBusinessInterestLimit(value: unknown): value is BusinessInterestLimitFactValue {
  if (!isRecord(value)) return false;
  return (
    isOptionalAmount(value.averageAnnualGrossReceipts) &&
    isOptionalAmount(value.priorYearCarryforward) &&
    isOptionalBoolean(value.taxShelter) &&
    isOptionalBoolean(value.rentalsAndFarmsOutsideLimit) &&
    isOptionalBoolean(value.passThroughsSubjectToLimit) &&
    (value.exceptedBusinessKeys === undefined ||
      (Array.isArray(value.exceptedBusinessKeys) &&
        value.exceptedBusinessKeys.every((key) => typeof key === "string"))) &&
    (value.carryforwardBusinessKey === undefined ||
      typeof value.carryforwardBusinessKey === "string") &&
    isParts(value.floorPlanInterest, "businessKey") &&
    isParts(value.businessInterestIncome, "businessKey") &&
    isParts(value.partnershipCarryforwards, "k1Key") &&
    ((value.partnershipCarryforwards ?? []) as Array<Record<string, unknown>>).every((part) =>
      isOptionalBoolean(part.partnershipExempt),
    )
  );
}

/* The return's answers; malformed when a field has the wrong type. */
export function readBusinessInterestLimitFact(facts: ReadonlyArray<FactRow>): {
  value: BusinessInterestLimitFactValue | undefined;
  malformed: boolean;
} {
  const row = facts.find(
    (fact) =>
      fact.category === BUSINESS_INTEREST_CATEGORY && fact.key === BUSINESS_INTEREST_LIMIT_KEY,
  );
  if (row === undefined) return { value: undefined, malformed: false };
  return isBusinessInterestLimit(row.value)
    ? { value: row.value, malformed: false }
    : { value: undefined, malformed: true };
}

/* A partnership's carried excess business interest expense; undefined with none. */
export function partnershipCarryforwardOf(
  facts: ReadonlyArray<FactRow>,
  k1Key: string,
): number | undefined {
  const parts = readBusinessInterestLimitFact(facts).value?.partnershipCarryforwards ?? [];
  const own = parts.filter((part) => part.k1Key === k1Key);
  return own.length === 0 ? undefined : sum(...own.map((part) => part.amount));
}

/* The answer whether a partnership with carried excess business interest expense is exempt this year; undefined when not given. */
export function partnershipExemptOf(
  facts: ReadonlyArray<FactRow>,
  k1Key: string,
): boolean | undefined {
  const parts = readBusinessInterestLimitFact(facts).value?.partnershipCarryforwards ?? [];
  return parts.find((part) => part.k1Key === k1Key && part.partnershipExempt !== undefined)
    ?.partnershipExempt;
}

/* A business's part of a list of parts, 0 with none. */
export function partOf(parts: BusinessInterestPart[] | undefined, businessKey: string): number {
  return sum(
    ...(parts ?? []).filter((part) => part.businessKey === businessKey).map((part) => part.amount),
  );
}
