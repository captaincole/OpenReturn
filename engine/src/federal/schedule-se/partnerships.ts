/*
 * A partner's net earnings from self-employment on Schedule SE: "Net farm
 * profit or (loss) from Schedule F, line 34, and farm partnerships, Schedule
 * K-1 (Form 1065), box 14, code A" on line 1a, and "Net profit or (loss) from
 * Schedule C, line 31; and Schedule K-1 (Form 1065), box 14, code A (other
 * than farming)" on line 2 (irs-1040sse-face-2025::sec::face-part-i::b01).
 * "If you were a general or limited partner ... include on line 1a or line 2,
 * whichever applies, the amount ... from box 14, code A"
 * (irs-1040sse-inst-2025::sec::partnership-income-or-loss::b01); the statute's
 * "distributive share (whether or not distributed) of income or loss"
 * (usc-26-2025::sec::s1402::a). Each partner reports their own share on their
 * own Schedule SE (::b02; irs-1065k1-inst-2025::sec::box-14-self-employment-earnings::b01),
 * so a K-1 counts for the person its holding names.
 *
 * A limited partner's box 14 code A holds only the guaranteed payments for
 * services (section 1402(a)(13)), which the partnership figures, so it goes on
 * as printed. A general partner reduces it "by any section 179 expense
 * deduction claimed, unreimbursed partnership expenses claimed, and depletion
 * claimed on oil and gas properties"
 * (irs-1065k1-inst-2025::sec::box-14-self-employment-earnings::b02). The
 * engine claims no unreimbursed partnership expenses (Schedule E has no row
 * for them), so that reduction is 0; a section 179 deduction (box 12) or oil
 * and gas depletion (box 20 code T) is claimed through forms the engine does
 * not figure for a K-1 (Form 4562, the partner's depletion), so a general
 * partner's line is a gap then. "If the amount in this box is a loss, enter
 * only the deductible amount" (::b02): the loss times the part of the K-1's
 * business losses the loss limits allow this year (QUESTIONS.md).
 *
 * A K-1 that prints gross farming or fishing income (code B) and no gross
 * nonfarm income (code C) is a farm partnership (code B is the farm optional
 * method's gross income, ::b02); one that prints both does not say which part
 * of code A is farming, so its line is a gap. Codes B and C are the gross
 * income of the optional methods (irs-1040sse-inst-2025::sec::instructions-for-part-ii::b03
 * to ::b05).
 */

import { isPartnershipK1Form, k1FormOfKey } from "../../facts/index.js";
import { sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { entityTitle, type PassThroughEntity, type PassThroughItem } from "../passThrough/items.js";
import { isLossOrDeduction, isPortfolio } from "../passThrough/itemTypes.js";
import { routedOnReturn } from "../passThrough/receipts.js";
import type { RoutedEntity } from "../passThrough/routing.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";

type Owner = "taxpayer" | "spouse";

/* One partnership K-1's part of line 1a or line 2. */
export type K1Earnings =
  | { kind: "amount"; amount: number }
  | { kind: "waits"; factKeys: string[] }
  | { kind: "gap"; reason: string };

export interface PartnerK1 {
  key: string;
  owner: Owner;
  side: "farm" | "nonfarm";
  earnings: K1Earnings;
  /* Box 14 code B (a farm) or code C (nonfarm), added; undefined when the K-1 prints none. */
  grossIncome: number | undefined;
}

/* One side (line 1a or line 2) of one person's partnership K-1s. */
export interface PartnerSide {
  any: boolean;
  /* The known amounts, added, cents kept. */
  profit: number;
  waits: boolean;
  gap: string | undefined;
  /* Codes B or C added; undefined when a K-1 on this side prints none. */
  grossIncome: number | undefined;
  k1s: PartnerK1[];
}

const EMPTY_SIDE: PartnerSide = {
  any: false,
  profit: 0,
  waits: false,
  gap: undefined,
  grossIncome: 0,
  k1s: [],
};

const typed = (entity: PassThroughEntity, type: PassThroughItem["type"]) =>
  entity.items.filter((item) => item.type === type);

const hasEarnings = (entity: PassThroughEntity) =>
  isPartnershipK1Form(entity.form) && typed(entity, "self_employment_earnings").length > 0;

/* The K-1's codes B and C decide the line; both printed is a gap. */
function sideOf(entity: PassThroughEntity): "farm" | "nonfarm" | "mixed" {
  const farm = typed(entity, "gross_farming_fishing_income").length > 0;
  const nonfarm = typed(entity, "gross_nonfarm_income").length > 0;
  if (farm && nonfarm) return "mixed";
  return farm ? "farm" : "nonfarm";
}

/* A sum of item amounts; undefined with no item or an item with no amount. */
function amountOf(items: PassThroughItem[]): number | undefined {
  if (items.length === 0 || items.some((item) => item.amount === undefined)) return undefined;
  return sum(...items.map((item) => item.amount));
}

/* The items a general partner's reduction needs a form the engine does not figure for. */
function reductionItems(entity: PassThroughEntity): string[] {
  const items = [...entity.items, ...entity.priorYearItems];
  const section179 = items.some(
    (item) => item.type === "section_179_deduction" && (item.amount ?? 0) !== 0,
  );
  const depletion = items.some(
    (item) => item.type === "other_information" && item.detail === "oil_gas_depletion",
  );
  return [
    ...(section179 ? ["the section 179 deduction claimed (box 12, Form 4562)"] : []),
    ...(depletion ? ["the depletion claimed on oil and gas properties (box 20 code T)"] : []),
  ];
}

/* A business loss for the loss limits: not portfolio, not a gift. */
const isBusinessLoss = (item: PassThroughItem) =>
  isLossOrDeduction(item.type, item.amount) &&
  !isPortfolio(item.type) &&
  item.type !== "charitable_contribution";

const lossTotal = (items: PassThroughItem[]) =>
  sum(...items.filter(isBusinessLoss).map((item) => Math.abs(item.amount ?? 0)));

/*
 * A loss in code A: only the deductible amount. The share of this year's
 * business losses the limits allow (all of it when none is held back).
 */
function deductibleShare(routed: RoutedEntity & { kind: "routed" | "unsupported" }): number {
  const whole = lossTotal(routed.entity.items);
  if (whole === 0) return 1;
  const allowed = lossTotal(routed.allowed.filter((item) => item.fromPriorYear !== true));
  return Math.min(1, allowed / whole);
}

/* The K-1's code A after the routes and the limits, before the general partner's reductions. */
function routedEarnings(routed: RoutedEntity, printed: number): K1Earnings {
  if (routed.kind === "waiting") return { kind: "waits", factKeys: routed.factKeys };
  const kept = routed.allowed.some((item) => item.type === "self_employment_earnings");
  if (routed.kind === "unsupported" && !kept) {
    return { kind: "gap", reason: routed.reasons.join(" ") };
  }
  if (printed >= 0) return { kind: "amount", amount: printed };
  return { kind: "amount", amount: printed * deductibleShare(routed) };
}

/* One partnership K-1's part of the person's Schedule SE. */
function earningsOf(routed: RoutedEntity, side: "farm" | "nonfarm" | "mixed"): K1Earnings {
  const { entity } = routed;
  const title = entityTitle(entity);
  if (side === "mixed") {
    return {
      kind: "gap",
      reason: `${title}: box 14 prints both gross farming income (code B) and gross nonfarm income (code C), and code A does not say which part goes on Schedule SE line 1a and which on line 2.`,
    };
  }
  const printed = amountOf(typed(entity, "self_employment_earnings"));
  if (printed === undefined) return { kind: "waits", factKeys: [entity.key] };
  const reductions = reductionItems(entity);
  const partnerType = entity.k1.form === "1065" ? entity.k1.partnerType : undefined;
  if (reductions.length > 0 && partnerType === undefined) {
    return { kind: "waits", factKeys: [entity.key] };
  }
  if (reductions.length > 0 && partnerType === "general") {
    return {
      kind: "gap",
      reason: `${title}: a general partner reduces box 14 code A by ${reductions.join(" and ")} before Schedule SE (irs-1065k1-inst-2025::sec::box-14-self-employment-earnings::b02), which the engine does not figure for a K-1.`,
    };
  }
  return routedEarnings(routed, printed);
}

/* Whose K-1 it is: the holding's owner; on a joint return a K-1 with no holding waits for it. */
function ownerOf(inputs: ResolverInputs, entity: PassThroughEntity): Owner | undefined {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  if (entity.holding === undefined) return joint ? undefined : "taxpayer";
  return entity.holding.owner ?? "taxpayer";
}

/* Every partnership K-1 on the return with box 14 code A; none without one, and no limits run then. */
export function partnerK1s(inputs: ResolverInputs): PartnerK1[] {
  const hasPartnership = inputs.facts.some(
    (fact) => fact.category === "k1" && isPartnershipK1Form(k1FormOfKey(fact.key)),
  );
  if (!hasPartnership) return [];
  return routedOnReturn(inputs)
    .filter((routed) => hasEarnings(routed.entity))
    .map((routed) => {
      const { entity } = routed;
      const side = sideOf(entity);
      const owner = ownerOf(inputs, entity);
      const earnings: K1Earnings =
        owner === undefined
          ? { kind: "waits", factKeys: [entity.holdingKey] }
          : earningsOf(routed, side);
      const grossType = side === "farm" ? "gross_farming_fishing_income" : "gross_nonfarm_income";
      return {
        key: entity.key,
        owner: owner ?? "taxpayer",
        side: side === "farm" ? "farm" : "nonfarm",
        earnings,
        grossIncome: amountOf(typed(entity, grossType)),
      };
    });
}

/* One side of one person's K-1s, added. */
export function partnerSide(
  k1s: ReadonlyArray<PartnerK1>,
  owner: Owner,
  side: "farm" | "nonfarm",
): PartnerSide {
  const own = k1s.filter((k1) => k1.owner === owner && k1.side === side);
  if (own.length === 0) return EMPTY_SIDE;
  const gaps = own.flatMap((k1) => (k1.earnings.kind === "gap" ? [k1.earnings.reason] : []));
  const grossParts = own.map((k1) => k1.grossIncome);
  return {
    any: true,
    profit: sum(...own.map((k1) => (k1.earnings.kind === "amount" ? k1.earnings.amount : 0))),
    waits: own.some((k1) => k1.earnings.kind === "waits"),
    gap: gaps.length > 0 ? gaps.join(" ") : undefined,
    grossIncome: grossParts.some((part) => part === undefined) ? undefined : sum(...grossParts),
    k1s: own,
  };
}

/* The fact keys the person's K-1s wait on. */
export const waitingKeys = (side: PartnerSide): string[] =>
  side.k1s.flatMap((k1) => (k1.earnings.kind === "waits" ? k1.earnings.factKeys : []));
