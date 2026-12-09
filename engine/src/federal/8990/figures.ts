/*
 * Form 8990 from the facts: Schedules A and B, Part I's lines 1 to 5 and 22 to
 * 31, and the interest each business deducts after the limit. The facts layer
 * calls it (businessesOnReturn, facts/kinds/activitiesOnReturn.ts), so it
 * imports no facts index and reads no form.
 */

import { makeBusinessFactKey, type BusinessFactValue } from "../../facts/kinds/business.js";
import {
  partOf,
  readBusinessInterestLimitFact,
  type BusinessInterestLimitFactValue,
  type BusinessInterestPart,
} from "../../facts/kinds/businessInterestLimit.js";
import {
  NO_BUSINESS,
  readBusinessPropertySaleFacts,
} from "../../facts/kinds/businessPropertySale.js";
import { statedFarmsOnReturn } from "../../facts/kinds/farm.js";
import { readLikeKindExchangeFacts } from "../../facts/kinds/likeKindExchange.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { passThroughEntitiesOnReturn, type PassThroughEntity } from "../passThrough/items.js";
import { isPortfolio, roleOf } from "../passThrough/itemTypes.js";
import {
  partnershipRowOf,
  sCorporationRowOf,
  section163jStatementOnly,
  type SCorporationRow,
} from "../passThrough/section163j.js";
import { mayBeBusiness, rentalInterestOf } from "../rentals/interestLimit.js";
import { farmInterestOf } from "../schedule-f/interestLimit.js";
import {
  atiBeforeFloor,
  businessPartOf,
  returnLevelGap,
  selfEmploymentPart,
  type BusinessPart,
} from "./ati.js";
import { basisHoldOf } from "./basisLimit.js";
import {
  disallowedBySource,
  GROSS_RECEIPTS_TEST_2025,
  isSmallBusinessTaxpayer,
  limitLines,
  type DisallowedSplit,
  type LimitLines,
  type PartnershipRow,
} from "./lines.js";
import { outsideEarnings } from "./outside.js";
import { ownerItemsGap } from "./ownerItems.js";
import { statementReason } from "./statement.js";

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

/* answer: the form's own answers are what is missing (resolveInfo.ts lists the fact). */
const waits = (answer: boolean): PartI => ({ kind: "waits", answer });

export interface BusinessInterestFigures {
  answers: BusinessInterestLimitFactValue | undefined;
  answersMalformed: boolean;
  /* True: a small business taxpayer, not subject to the limit; undefined while an answer is missing. */
  small: boolean | undefined;
  scheduleA: Array<ScheduleEntry<PartnershipRow>>;
  scheduleB: Array<ScheduleEntry<SCorporationRow>>;
  /* K-1s whose section 163(j) box is printed STMT: their amounts are not known. */
  statementOnlyKeys: string[];
  /* A K-1 item of the owner's own that line 22 cannot take (ownerItems.ts). */
  ownerItemsGap?: string;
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

function schedules(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const { entities } = passThroughEntitiesOnReturn(facts, joint);
  const scheduleA = entities.flatMap((entity) => {
    const row = partnershipRowOf(entity);
    if (row === undefined) return [];
    const basisHold = basisHoldOf(entity, row.currentExcessExpense);
    return [entry(entity, basisHold === undefined ? row : { ...row, basisHold })];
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
    ownerItemsGap: ownerItemsGap(entities),
  };
}

const stated = (amount: number | undefined) => sum(amount);

/* The rentals that may be a trade or business and the farms, each with interest. */
function rentalsAndFarmsWithInterest(facts: ReadonlyArray<FactRow>, joint: boolean): string[] {
  const rentals = statedRentalsOnReturn(facts, joint).properties.filter(
    ({ value }) => mayBeBusiness(value) && rentalInterestOf(value) > 0,
  );
  const farms = statedFarmsOnReturn(facts, joint).farms.filter(
    ({ value }) => farmInterestOf(value) > 0,
  );
  return [...rentals, ...farms].map(({ key }) => key);
}

const RENTAL_OR_FARM_INTEREST =
  "A rental or farm on the return is a trade or business under the limit: its interest on Schedule E or Schedule F belongs on line 1, which the engine does not figure.";

/* Line 1 with a rental's or farm's interest: the answers say whether it is under the limit. */
function line1GapOf(answers: BusinessInterestLimitFactValue | undefined) {
  if (answers?.rentalsAndFarmsOutsideLimit === true) return undefined;
  return answers?.rentalsAndFarmsOutsideLimit === false ? RENTAL_OR_FARM_INTEREST : "waits";
}

/* Why the answers leave Part I open: a rental or farm, or an exempt pass-through. */
function answersGap(
  answers: BusinessInterestLimitFactValue,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  hasBusinessK1: boolean,
): string | "waits" | undefined {
  const rentalsOrFarms =
    statedRentalsOnReturn(facts, joint).properties.length > 0 ||
    statedFarmsOnReturn(facts, joint).farms.length > 0;
  if (rentalsOrFarms && answers.rentalsAndFarmsOutsideLimit === undefined) return "waits";
  if (rentalsOrFarms && answers.rentalsAndFarmsOutsideLimit === false)
    return "A rental or farm on the return is a trade or business under the limit: its interest on Schedule E or Schedule F and its income in line 22 are not modeled.";
  if (hasBusinessK1 && answers.passThroughsSubjectToLimit === undefined) return "waits";
  if (hasBusinessK1 && answers.passThroughsSubjectToLimit === false)
    return "A partnership or S corporation on the return is not subject to section 163(j): the owner's share of its items goes on line 13 from a statement the entity gives, which the K-1 fact does not hold.";
  return undefined;
}

/*
 * A Form 4797 sale or a Form 8824 exchange of property a Schedule C business
 * used: its gain or loss is allocable to the business, so it stays in line 22
 * ("ATI means tentative taxable income ... computed without regard to: • Any
 * item of income, gain, deduction, or loss, which is not properly allocable to
 * a trade or business", irs-8990-inst-2025::sec::who-must-file::b17). The sum
 * in ati.ts does not take it: a gap. A sale that names no activity yet waits
 * (Form 4797 asks for it).
 */
function propertySaleGap(
  facts: ReadonlyArray<FactRow>,
  businesses: Business[],
): string | "waits" | undefined {
  const keys = new Set(businesses.map((business) => business.key));
  const sales = readBusinessPropertySaleFacts(facts).sales.map(({ value }) => value);
  const exchanges = readLikeKindExchangeFacts(facts).facts.map(({ value }) => value.givenUp);
  const named = [...sales, ...exchanges].find(
    ({ businessId, rentalId }) =>
      rentalId === undefined &&
      businessId !== undefined &&
      businessId !== NO_BUSINESS &&
      keys.has(makeBusinessFactKey(businessId)),
  );
  if (named)
    return `A property the business used was sold or exchanged (${named.description}): its gain or loss on Form 4797 is business income in line 22, which the engine does not add to it.`;
  const unanswered = sales.some(
    ({ businessId, rentalId }) => businessId === undefined && rentalId === undefined,
  );
  return unanswered ? "waits" : undefined;
}

/*
 * A business the floor plan interest or the business interest income names
 * that is not a Schedule C business on this return (a spouse's on a separate
 * return, or a key that changed): lines 4 and 23 leave it out, and Part I
 * cannot tell where its amount belongs (law audit 8990-F25).
 */
function strayBusinessKey(
  answers: BusinessInterestLimitFactValue,
  businesses: Business[],
): string | undefined {
  const keys = new Set(businesses.map((business) => business.key));
  const parts = [...(answers.floorPlanInterest ?? []), ...(answers.businessInterestIncome ?? [])];
  return parts.find((part) => part.amount > 0 && !keys.has(part.businessKey))?.businessKey;
}

/* The return's Schedule C businesses: those under the limit, the excepted ones (8990-F11), and all. */
interface Activities {
  limited: Business[];
  excepted: Business[];
  all: Business[];
}

/* Why Part I cannot be figured before its arithmetic, waits(...) while an answer is missing, or undefined. */
function partIStop(
  activities: Activities,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  base: Omit<BusinessInterestFigures, "partI">,
  hasBusinessK1: boolean,
): PartI | undefined {
  const answers = base.answers as BusinessInterestLimitFactValue;
  const open = answersGap(answers, facts, joint, hasBusinessK1);
  if (open === "waits") return waits(true);
  if (open !== undefined) return { kind: "gap", reason: open };
  if (base.statementOnlyKeys.length > 0)
    return {
      kind: "gap",
      reason: statementReason(base.statementOnlyKeys),
    };
  if (base.ownerItemsGap !== undefined) return { kind: "gap", reason: base.ownerItemsGap };
  if (base.scheduleA.some(({ row }) => row.exemptUnknown === true)) return waits(true);
  const basis = base.scheduleA.map(({ row }) => row.basisHold).find((hold) => hold !== undefined);
  if (basis?.kind === "gap") return basis;
  if (basis?.kind === "waits") return waits(false);
  const stray = strayBusinessKey(answers, activities.limited);
  if (stray !== undefined)
    return {
      kind: "gap",
      reason: `The answers give floor plan interest or business interest income to ${stray}, which is not a Schedule C business under the limit on this return.`,
    };
  const returnGap = returnLevelGap(facts);
  if (returnGap) return { kind: "gap", reason: returnGap };
  const sold = propertySaleGap(facts, activities.limited);
  if (sold === "waits") return waits(false);
  if (sold !== undefined) return { kind: "gap", reason: sold };
  return undefined;
}

/* Each business's part of line 22 and the self-employment tax deduction, or why they stop. */
function partsAndDeduction(
  activities: Activities,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  answers: BusinessInterestLimitFactValue,
): PartI | { parts: BusinessPart[]; deduction: number } {
  const onReturn = activities.all.map((business) => business.value);
  const figured = activities.limited.map(({ key, value }) =>
    businessPartOf(key, value, onReturn, answers),
  );
  const stopped = figured.find((part) => part.kind === "gap");
  if (stopped?.kind === "gap") return stopped;
  if (figured.some((part) => part.kind === "waits")) return waits(false);
  const parts = figured.flatMap((part) => (part.kind === "known" ? [part.value] : []));
  const outside = outsideEarnings(activities.excepted, activities.all, facts, joint);
  if (outside.kind === "waits") return waits(false);
  if (outside.kind === "gap") return outside;
  const selfEmployment = selfEmploymentPart(parts, facts, joint, outside.value);
  if (selfEmployment.kind === "waits") return waits(false);
  if (selfEmployment.kind === "gap") return selfEmployment;
  return { parts, deduction: selfEmployment.value };
}

/* Part I for a taxpayer subject to the limit. */
function partIOf(
  activities: Activities,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  base: Omit<BusinessInterestFigures, "partI">,
  hasBusinessK1: boolean,
): PartI {
  const answers = base.answers as BusinessInterestLimitFactValue;
  const stop = partIStop(activities, facts, joint, base, hasBusinessK1);
  if (stop !== undefined) return stop;
  const known = partsAndDeduction(activities, facts, joint, answers);
  if ("kind" in known) return known;
  const { parts, deduction } = known;
  const ati = atiBeforeFloor(parts, deduction, base.excessTaxableIncome);
  const line22 = atLeast(0, ati);
  const lines = limitLines({
    line1: base.line1,
    line2: base.line2,
    line3: base.treatedAsPaid,
    line4: base.line4,
    line22,
    line23: base.line23,
    line24: base.excessInterestIncome,
  });
  const currentBySource = parts.flatMap((part) => [
    part.mortgageInterest,
    part.otherInterest - part.floorPlanInterest,
  ]);
  const split = disallowedBySource(lines.line31, base.line2, [
    ...currentBySource,
    base.treatedAsPaid,
  ]);
  if (split.carryforwardAllowed > 0) {
    const named = answers.carryforwardBusinessKey;
    if (named === undefined) return waits(true);
    if (!activities.limited.some((business) => business.key === named))
      return {
        kind: "gap",
        reason: `The carryforward is deducted with ${named}, which is not a Schedule C business under the limit on this return.`,
      };
  }
  return {
    kind: "figured",
    parts,
    selfEmploymentDeduction: deduction,
    atiBeforeFloor: ati,
    line22,
    lines,
    split,
  };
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
    ownerItemsGap: k1.ownerItemsGap,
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
