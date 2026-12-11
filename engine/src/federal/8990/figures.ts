/*
 * Form 8990 from the facts: Schedules A and B, Part I's lines 1 to 5 and 22 to
 * 31, and the interest each business deducts after the limit. The facts layer
 * calls it (businessesOnReturn, facts/kinds/activitiesOnReturn.ts), so it
 * imports no facts index and reads no form.
 */

import { type BusinessFactValue } from "../../facts/kinds/business.js";
import {
  partOf,
  readBusinessInterestLimitFact,
  type BusinessInterestLimitFactValue,
  type BusinessInterestPart,
} from "../../facts/kinds/businessInterestLimit.js";
import { statedFarmsOnReturn } from "../../facts/kinds/farm.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { roundDollars, sum } from "../../money.js";
import { passThroughEntitiesOnReturn, type PassThroughEntity } from "../passThrough/items.js";
import { isPortfolio, roleOf } from "../passThrough/itemTypes.js";
import {
  partnershipRowOf,
  sCorporationRowOf,
  section163jStatementOnly,
  type SCorporationRow,
} from "../passThrough/section163j.js";
import {
  farmRentalInterestOf,
  farmRentalsOnReturn,
  mayBeBusiness,
  rentalInterestOf,
} from "../rentals/interestLimit.js";
import { farmInterestOf } from "../schedule-f/interestLimit.js";
import { type BusinessPart } from "./ati.js";
import { basisLimitOf, negativeExpenseCarriedIn } from "./basisLimit.js";
import {
  GROSS_RECEIPTS_TEST_2025,
  isSmallBusinessTaxpayer,
  partnershipRow,
  type DisallowedSplit,
  type LimitLines,
  type PartnershipRow,
} from "./lines.js";
import { ownerItemsOf, type OwnerItems } from "./ownerItems.js";
import { partIOf, type Activities } from "./partI.js";

type FactRow = { key: string; value: unknown; category: string };
type Business = { key: string; value: BusinessFactValue };

export interface ScheduleEntry<Row> {
  key: string;
  name: string;
  ein: string;
  row: Row;
}

/*
 * Part I for a taxpayer subject to the limit:
 * - figured: every line from the facts, and the split of line 31 by source;
 * - waits: an answer is missing;
 * - gap: line 22 cannot be summed from the facts (the reason says why).
 */
export type PartI =
  | {
      kind: "figured";
      parts: BusinessPart[];
      selfEmploymentDeduction: number;
      /* Adjusted taxable income before line 22's floor at zero (Section II reads it). */
      atiBeforeFloor: number;
      line22: number;
      lines: LimitLines;
      split: DisallowedSplit;
    }
  | { kind: "waits"; answer: boolean }
  | { kind: "gap"; reason: string };

export interface BusinessInterestFigures {
  answers: BusinessInterestLimitFactValue | undefined;
  answersMalformed: boolean;
  /* True: a small business taxpayer, not subject to the limit; undefined while an answer is missing. */
  small: boolean | undefined;
  scheduleA: Array<ScheduleEntry<PartnershipRow>>;
  scheduleB: Array<ScheduleEntry<SCorporationRow>>;
  /* K-1s whose section 163(j) box is printed STMT: their amounts are not known. */
  statementOnlyKeys: string[];
  /* The K-1 items of the owner's own in line 22, and lines 13 and 20 (ownerItems.ts). */
  ownerItems: OwnerItems;
  /* Each business with interest on line 16a or 16b, before the limit. */
  businessesWithInterest: string[];
  /* Each rental that may be a trade or business, and each farm, with interest (Schedule E lines 12 and 13, Schedule F lines 21a and 21b). */
  rentalsAndFarmsWithInterest: string[];
  /*
   * Line 1 holds the interest of every trade or business under the limit:
   * a gap while a rental's or farm's interest is under it, "waits" while the
   * answers do not say (law audit 8990-F1).
   */
  line1Gap?: string | "waits";
  line1: number;
  line2: number;
  /*
   * A small business taxpayer deducts all of line 2 this year (QUESTIONS.md
   * item 13) on line 16b of a Schedule C business; with none on the return
   * the deduction has no line, a named gap (law audit 8990-F8).
   */
  carryforwardWithoutBusiness?: string;
  line4: number;
  line23: number;
  /* Schedule A line 44 column (h), Schedule B line 46 columns (c) and (d), Schedule A line 44 (f) and (g). */
  treatedAsPaid: number;
  excessTaxableIncome: number;
  excessInterestIncome: number;
  partI: PartI | undefined;
}

const entry = <Row>(entity: PassThroughEntity, row: Row): ScheduleEntry<Row> => ({
  key: entity.key,
  name: entity.name,
  ein: entity.ein,
  row,
});

/* A partnership whose only section 163(j) amount is negative section 163(j) expense carried in (8990-F30). */
function carriedOnlyRow(entity: PassThroughEntity): PartnershipRow | undefined {
  if (!isPartnershipK1Form(entity.form) || negativeExpenseCarriedIn(entity) <= 0) return undefined;
  return partnershipRow({
    currentExcessExpense: 0,
    priorCarryforward: 0,
    excessTaxableIncome: 0,
    excessInterestIncome: 0,
    disposedOfEntirely: entity.holding?.disposedOfEntirely === true,
  });
}

/*
 * Columns (c) and (d) after the partner's basis (basisLimit.ts, 8990-F30):
 * this year's amount the basis covers, and the carried negative section
 * 163(j) expense it now covers; or the row waits for the basis, or is a gap.
 */
function withBasisLimit(entity: PassThroughEntity, row: PartnershipRow): PartnershipRow {
  const limit = basisLimitOf(entity, row.currentExcessExpense);
  if (limit === undefined) return row;
  if ("kind" in limit) return { ...row, basisHold: limit };
  const figured = partnershipRow({
    currentExcessExpense: limit.currentAllowed,
    priorCarryforward: sum(row.priorCarryforward, limit.carriedFreed),
    excessTaxableIncome: row.excessTaxableIncome,
    excessInterestIncome: row.excessInterestIncome,
    partnershipExempt: row.partnershipExempt,
    disposedOfEntirely: row.disposedOfEntirely,
  });
  const thisYear = row.currentExcessExpense - limit.currentAllowed;
  if (thisYear === 0 && limit.carriedFreed === 0 && limit.suspended === 0) return row;
  return {
    ...row,
    ...figured,
    negativeExpense: { thisYear, freed: limit.carriedFreed, suspended: limit.suspended },
  };
}

function schedules(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const { entities } = passThroughEntitiesOnReturn(facts, joint);
  const scheduleA = entities.flatMap((entity) => {
    const row = partnershipRowOf(entity) ?? carriedOnlyRow(entity);
    return row === undefined ? [] : [entry(entity, withBasisLimit(entity, row))];
  });
  const scheduleB = entities.flatMap((entity) => {
    const row = sCorporationRowOf(entity);
    return row ? [entry(entity, row)] : [];
  });
  // A partnership or S corporation with a trade or business item (not portfolio, not information).
  const businessK1s = entities.filter(
    (entity) =>
      entity.form !== "1041" &&
      entity.items.some(
        (item) => ["income", "deduction"].includes(roleOf(item.type)) && !isPortfolio(item.type),
      ),
  );
  return {
    scheduleA,
    scheduleB,
    statementOnlyKeys: entities.filter(section163jStatementOnly).map((entity) => entity.key),
    businessK1s,
    ownerItems: ownerItemsOf(entities),
  };
}

const stated = (amount: number | undefined) => sum(amount);

/* The rentals that may be a trade or business, the farms and the Form 4835 farm rentals (law audit 4835-F2), each with interest. */
function rentalsAndFarmsWithInterest(facts: ReadonlyArray<FactRow>, joint: boolean): string[] {
  const rentals = statedRentalsOnReturn(facts, joint).properties.filter(
    ({ value }) => mayBeBusiness(value) && rentalInterestOf(value) > 0,
  );
  const farms = statedFarmsOnReturn(facts, joint).farms.filter(
    ({ value }) => farmInterestOf(value) > 0,
  );
  const farmRentals = farmRentalsOnReturn(facts, joint).filter(
    ({ value }) => farmRentalInterestOf(value) > 0,
  );
  return [...rentals, ...farms, ...farmRentals].map(({ key }) => key);
}

const RENTAL_OR_FARM_INTEREST =
  "A rental or farm on the return is a trade or business under the limit: its interest on Schedule E, Schedule F or Form 4835 belongs on line 1, which the engine does not figure.";

/* Line 1 with a rental's or farm's interest: the answers say whether it is under the limit. */
function line1GapOf(answers: BusinessInterestLimitFactValue | undefined) {
  if (answers?.rentalsAndFarmsOutsideLimit === true) return undefined;
  return answers?.rentalsAndFarmsOutsideLimit === false ? RENTAL_OR_FARM_INTEREST : "waits";
}

/* The partnerships with excess business interest expense, this year's or carried: the form files for them. */
export const partnershipExcessKeys = (figures: BusinessInterestFigures): string[] =>
  figures.scheduleA
    .filter(
      ({ row }) =>
        row.currentExcessExpense > 0 ||
        row.priorCarryforward > 0 ||
        (row.statementColumns ?? []).includes("excessExpense"),
    )
    .map(({ key }) => key);

/*
 * The businesses with interest, when the 2025 gross receipts of every business
 * on the return together are above the $31 million test: the test takes "all
 * trades or businesses of the taxpayer" (section 448(c)), so a business with
 * no interest still counts. Empty otherwise.
 */
export function largeBusinessKeys(figures: BusinessInterestFigures, businesses: Business[]) {
  const receipts = sum(...businesses.map(({ value }) => value.grossReceipts));
  if (receipts <= GROSS_RECEIPTS_TEST_2025) return [];
  return businesses
    .filter(({ key }) => figures.businessesWithInterest.includes(key))
    .map(({ key }) => key);
}

/* Every figure of Form 8990 from the facts; businesses are the return's Schedule C businesses before the limit. */
export function businessInterestFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  businesses: Business[],
): BusinessInterestFigures {
  const { value: answers, malformed } = readBusinessInterestLimitFact(facts);
  const k1 = schedules(facts, joint);
  const exceptedKeys = new Set(answers?.exceptedBusinessKeys ?? []);
  const activities: Activities = {
    limited: businesses.filter(({ key }) => !exceptedKeys.has(key)),
    excepted: businesses.filter(({ key }) => exceptedKeys.has(key)),
    all: businesses,
  };
  const limited = activities.limited;
  // Lines 16a and 16b as Schedule C prints them.
  const interestOf = (business: BusinessFactValue) =>
    sum(
      roundDollars(business.expenses?.mortgageInterest),
      roundDollars(business.expenses?.otherInterest),
    );
  const onReturn = (parts: BusinessInterestPart[] | undefined) =>
    roundDollars(sum(...limited.map(({ key }) => partOf(parts, key))));
  const floorPlan = onReturn(answers?.floorPlanInterest);
  const rentalsAndFarms = rentalsAndFarmsWithInterest(facts, joint);
  const base: Omit<BusinessInterestFigures, "partI"> = {
    answers,
    answersMalformed: malformed,
    small: isSmallBusinessTaxpayer(answers?.taxShelter, answers?.averageAnnualGrossReceipts),
    scheduleA: k1.scheduleA,
    scheduleB: k1.scheduleB,
    statementOnlyKeys: k1.statementOnlyKeys,
    ownerItems: k1.ownerItems,
    businessesWithInterest: limited
      .filter((business) => interestOf(business.value) > 0)
      .map((business) => business.key),
    rentalsAndFarmsWithInterest: rentalsAndFarms,
    line1Gap: rentalsAndFarms.length > 0 ? line1GapOf(answers) : undefined,
    line1: 0,
    line2: stated(answers?.priorYearCarryforward),
    line4: floorPlan,
    line23: onReturn(answers?.businessInterestIncome),
    treatedAsPaid: sum(...k1.scheduleA.map(({ row }) => row.treatedAsPaid)),
    excessTaxableIncome: sum(
      ...k1.scheduleA.map(({ row }) => row.excessTaxableIncome),
      ...k1.scheduleB.map(({ row }) => row.excessTaxableIncome),
    ),
    excessInterestIncome: sum(
      ...k1.scheduleA.map(({ row }) => row.excessInterestIncome),
      ...k1.scheduleB.map(({ row }) => row.excessInterestIncome),
    ),
  };
  base.line1 = sum(...limited.map((business) => interestOf(business.value))) - floorPlan;
  if (base.small === true && base.line2 > 0 && limited.length === 0)
    base.carryforwardWithoutBusiness =
      "A small business taxpayer deducts all of last year's disallowed business interest expense carryforward this year (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b27), and the engine deducts it only on line 16b of a Schedule C business; this return has none.";
  const partI =
    base.small === false
      ? partIOf(activities, facts, joint, base, k1.businessK1s.length > 0)
      : undefined;
  return { ...base, partI };
}
