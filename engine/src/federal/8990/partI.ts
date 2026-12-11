/*
 * Part I of Form 8990 for a taxpayer subject to the limit, from the facts
 * (figures.ts calls it): why it stops (an answer, a gap), each business's
 * part of line 22 and the self-employment tax deduction (ati.ts), then the
 * limit and the split of line 31 by source (lines.ts).
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { makeBusinessFactKey } from "../../facts/kinds/business.js";
import type { BusinessInterestLimitFactValue } from "../../facts/kinds/businessInterestLimit.js";
import {
  NO_BUSINESS,
  readBusinessPropertySaleFacts,
} from "../../facts/kinds/businessPropertySale.js";
import { statedFarmsOnReturn } from "../../facts/kinds/farm.js";
import { readLikeKindExchangeFacts } from "../../facts/kinds/likeKindExchange.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { atLeast, sum } from "../../money.js";
import { farmRentalsOnReturn } from "../rentals/interestLimit.js";
import {
  atiBeforeFloor,
  businessPartOf,
  returnLevelGap,
  selfEmploymentPart,
  type BusinessPart,
} from "./ati.js";
import type { BusinessInterestFigures, PartI } from "./figures.js";
import { disallowedBySource, limitLines, statementReason } from "./lines.js";
import { outsideEarnings } from "./outside.js";

type FactRow = { key: string; value: unknown; category: string };
type Business = { key: string; value: BusinessFactValue };

/* answer: the form's own answers are what is missing (resolveInfo.ts lists the fact). */
const waits = (answer: boolean): PartI => ({ kind: "waits", answer });

/* Why the answers leave Part I open: a rental or farm, or an exempt pass-through. */
function answersGap(
  answers: BusinessInterestLimitFactValue,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  hasBusinessK1: boolean,
): string | "waits" | undefined {
  const rentalsOrFarms =
    statedRentalsOnReturn(facts, joint).properties.length > 0 ||
    statedFarmsOnReturn(facts, joint).farms.length > 0 ||
    farmRentalsOnReturn(facts, joint).length > 0;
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
export interface Activities {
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
  if (base.ownerItems.kind === "gap") return base.ownerItems;
  if (base.ownerItems.kind === "waits") return waits(false);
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
export function partIOf(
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
  const owner = base.ownerItems.kind === "known" ? base.ownerItems.ati : 0;
  const ati = sum(atiBeforeFloor(parts, deduction, base.excessTaxableIncome), owner);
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
