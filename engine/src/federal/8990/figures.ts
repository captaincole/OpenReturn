/*
 * Form 8990 from the facts: Schedules A and B, Part I's lines 1 to 5 and 22 to
 * 31, and the interest each business deducts after the limit. The facts layer
 * calls it (businessesOnReturn, facts/kinds/activitiesOnReturn.ts), so it
 * imports no facts index and reads no form.
 */

import {
  partOf,
  readBusinessInterestLimitFact,
  type BusinessInterestLimitFactValue,
  type BusinessInterestPart,
} from "../../facts/kinds/businessInterestLimit.js";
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
  businessInterestOf,
  interestOfOthers,
  keysOf,
  mayBeUnderLimit,
  NO_OTHERS,
  receiptsOfAll,
  underLimit,
  type LimitActivities,
  type OtherActivities,
} from "./activities.js";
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
  /* Each business under the limit with interest on line 16a or 16b, before the limit. */
  businessesWithInterest: string[];
  /* The rentals, farms and farm rentals that may be under the limit (activities.ts mayBeUnderLimit). */
  othersMayBeUnderLimit: OtherActivities;
  /* Those under it: none while the answers do not say (line1Gap). */
  othersUnderLimit: OtherActivities;
  /* Each of those that may be under the limit with interest (Schedule E lines 12 and 13, Schedule F lines 21a and 21b, Form 4835 lines 19a and 19b). */
  rentalsAndFarmsWithInterest: string[];
  /*
   * Line 1 holds the interest of every trade or business under the limit:
   * "waits" while the answers do not say whether a rental or farm is under it
   * (law audit 8990-F1).
   */
  line1Gap?: string | "waits";
  line1: number;
  line2: number;
  /*
   * A small business taxpayer deducts all of line 2 this year (QUESTIONS.md
   * item 13) on the other interest line of the activity the answers name; with
   * no business, rental, farm or farm rental on the return the deduction has
   * no line, a named gap (law audit 8990-F8).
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
    // A K-1's gross farming income shares a farm rental's line 10 limit (rentalFarmParts.ts).
    farming: entities.some((entity) =>
      entity.items.some((item) => item.type === "gross_farming_fishing_income"),
    ),
  };
}

const stated = (amount: number | undefined) => sum(amount);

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
 * The activities with interest that may be under the limit, when the 2025
 * gross receipts of every trade or business on the return together are above
 * the $31 million test (activities.ts receiptsOfAll). Empty otherwise.
 */
export function largeActivityKeys(figures: BusinessInterestFigures, activities: LimitActivities) {
  if (receiptsOfAll(activities) <= GROSS_RECEIPTS_TEST_2025) return [];
  return [...figures.businessesWithInterest, ...figures.rentalsAndFarmsWithInterest];
}

/* The rentals, farms and farm rentals with interest, by fact key. */
const withInterest = (others: OtherActivities) =>
  interestOfOthers(others)
    .filter(({ interest }) => interest > 0)
    .map(({ key }) => key);

/* The other interest lines' total of the rentals, farms and farm rentals, as their facts state them. */
const othersInterest = (others: OtherActivities) =>
  sum(...interestOfOthers(others).map(({ interest }) => interest));

/* A Form 4835 farm rental next to other farming shares line 10's 25% limit (rentalFarmParts.ts). */
function otherFarmingThan(activities: LimitActivities, k1Farming: boolean) {
  return activities.farms.length + activities.farmRentals.length > 1 || k1Farming;
}

/* The activities Part I reads: the Schedule C businesses under the limit and excepted, the others under it, the farms outside it. */
function partIActivities(
  all: LimitActivities,
  answers: BusinessInterestLimitFactValue | undefined,
  others: OtherActivities,
  k1Farming: boolean,
): Activities {
  const exceptedKeys = new Set(answers?.exceptedBusinessKeys ?? []);
  const othersKeys = new Set(keysOf(others));
  return {
    limited: all.businesses.filter(({ key }) => !exceptedKeys.has(key)),
    excepted: all.businesses.filter(({ key }) => exceptedKeys.has(key)),
    all: all.businesses,
    others,
    outsideFarms: all.farms.filter(({ key }) => !othersKeys.has(key)),
    otherFarming: otherFarmingThan(all, k1Farming),
  };
}

/* Schedules A and B, the owner's own K-1 items, line 3 (Schedule A line 44 column (h)) and the excess amounts. */
function k1Figures(k1: ReturnType<typeof schedules>) {
  const rows = [...k1.scheduleA.map(({ row }) => row), ...k1.scheduleB.map(({ row }) => row)];
  return {
    scheduleA: k1.scheduleA,
    scheduleB: k1.scheduleB,
    statementOnlyKeys: k1.statementOnlyKeys,
    ownerItems: k1.ownerItems,
    treatedAsPaid: sum(...k1.scheduleA.map(({ row }) => row.treatedAsPaid)),
    excessTaxableIncome: sum(...rows.map((row) => row.excessTaxableIncome)),
    excessInterestIncome: sum(...rows.map((row) => row.excessInterestIncome)),
  };
}

const NO_ACTIVITY_FOR_CARRYFORWARD =
  "A small business taxpayer deducts all of last year's disallowed business interest expense carryforward this year (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b27) on the interest line of the trade or business it came from, and this return has no business, rental, farm or farm rental that is not excepted to deduct it on.";

/* Every figure of Form 8990 from the facts; activities are the return's activities before the limit. */
export function businessInterestFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  all: LimitActivities,
): BusinessInterestFigures {
  const { value: answers, malformed } = readBusinessInterestLimitFact(facts);
  const k1 = schedules(facts, joint);
  const candidates = mayBeUnderLimit(all, answers);
  const under = underLimit(all, answers);
  const others = under === "waits" ? NO_OTHERS : under;
  const activities = partIActivities(all, answers, others, k1.farming);
  const limited = activities.limited;
  const onReturn = (parts: BusinessInterestPart[] | undefined) =>
    roundDollars(sum(...limited.map(({ key }) => partOf(parts, key))));
  const floorPlan = onReturn(answers?.floorPlanInterest);
  const small = isSmallBusinessTaxpayer(answers?.taxShelter, answers?.averageAnnualGrossReceipts);
  const line2 = stated(answers?.priorYearCarryforward);
  const noActivity = limited.length + keysOf(candidates).length === 0;
  const base: Omit<BusinessInterestFigures, "partI"> = {
    answers,
    answersMalformed: malformed,
    small,
    ...k1Figures(k1),
    businessesWithInterest: limited
      .filter((business) => businessInterestOf(business.value) > 0)
      .map((business) => business.key),
    othersMayBeUnderLimit: candidates,
    othersUnderLimit: others,
    rentalsAndFarmsWithInterest: withInterest(candidates),
    line1Gap: under === "waits" ? "waits" : undefined,
    line1: sum(
      ...limited.map(({ value }) => businessInterestOf(value)),
      -floorPlan,
      othersInterest(others),
    ),
    line2,
    carryforwardWithoutBusiness:
      small === true && line2 > 0 && noActivity ? NO_ACTIVITY_FOR_CARRYFORWARD : undefined,
    line4: floorPlan,
    line23: onReturn(answers?.businessInterestIncome),
  };
  const partI =
    small === false
      ? partIOf(activities, facts, joint, base, k1.businessK1s.length > 0)
      : undefined;
  return { ...base, partI };
}
