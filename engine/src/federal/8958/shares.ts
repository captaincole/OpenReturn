/*
 * What Form 8958 gives the return, for Form 1040 (1040/communityProperty.ts).
 * "On the appropriate lines of your separate return, list only your share of
 * the income and deductions" (irs-pub-555-2025::sec::separate-return-preparation::b01):
 * the filer reports column B. The engine's lines read the filer's own
 * documents, which hold the filer's own items in full (column A). So each
 * group of items gives two totals: column B, and column A of the items whose
 * owner is the filer. The two differ when an item splits.
 *
 * The groups follow the Form 1040 line that takes the items: wages (line 1a)
 * and their withholding (line 25a), the other withholding (line 25b), interest
 * (2b), dividends (3a, 3b), each Schedule 1 source on Form 8958 lines 4, 5 and 8
 * (line 8), capital gains (7a), IRAs (4b), pensions (5b), social security (6a, 6b), the
 * self-employment tax (lines 10 and 23), joint estimated tax (26) and the
 * other items of line 12 (line 9, the first line an item of unknown kind can
 * reach).
 */

import type {
  CommunityPropertyItemFact,
  CommunityPropertyItemFactValue,
} from "../../facts/index.js";
import { roundToPlaces, sum } from "../../money.js";
import type { PayerAmount } from "../schedule-b/filingInfo.js";
import type { ContextState } from "./form.js";
import { rowOf, splitOf } from "./lines.js";

export type ShareGroup =
  | "wages"
  | "wageWithholding"
  | "otherWithholding"
  | "interest"
  | "dividends"
  | "stateRefund"
  | "business"
  | "rents"
  | "capitalGain"
  | "ira"
  | "pension"
  | "socialSecurity"
  | "selfEmploymentTax"
  | "estimatedPayments"
  | "otherItems";

/*
 * One group: an answer still missing, a gap, or the two totals. `ownItems` is
 * undefined when an item does not say whose it is.
 */
export type GroupShare =
  | { kind: "waits" }
  | { kind: "gap"; reason: string }
  | {
      kind: "amounts";
      taxpayerShare: number;
      ownItems: number | undefined;
      ownAmounts?: number[];
      hasSplit?: boolean;
    };

export type Form8958Shares = Partial<Record<ShareGroup, GroupShare>>;

const LINE_GROUP: Record<CommunityPropertyItemFactValue["line"], ShareGroup> = {
  wages: "wages",
  interest: "interest",
  dividends: "dividends",
  state_income_tax_refund: "stateRefund",
  self_employment_income: "business",
  capital_gain_or_loss: "capitalGain",
  pension: "pension",
  rents_royalties_partnerships_estates_trusts: "rents",
  self_employment_tax: "selfEmploymentTax",
  other: "otherItems",
};

function incomeGroup(item: CommunityPropertyItemFactValue): ShareGroup {
  if (item.kind === "ira") return "ira";
  if (item.kind === "social_security") return "socialSecurity";
  if (item.kind === "joint_estimated_tax_payments") return "estimatedPayments";
  return LINE_GROUP[item.line];
}

const withholdingGroup = (item: CommunityPropertyItemFactValue): ShareGroup =>
  item.line === "wages" ? "wageWithholding" : "otherWithholding";

interface Member {
  fact: CommunityPropertyItemFact;
  amount: number;
}

function membersByGroup(items: CommunityPropertyItemFact[]): Map<ShareGroup, Member[]> {
  const groups = new Map<ShareGroup, Member[]>();
  const add = (group: ShareGroup, member: Member) =>
    groups.set(group, [...(groups.get(group) ?? []), member]);
  for (const fact of items) {
    const { amount, federalWithholding } = fact.value;
    add(incomeGroup(fact.value), { fact, amount });
    // On line 25b a stated zero can account for the filer's cents, unlike an omitted answer.
    const checksOwnWithholding = fact.value.line !== "wages" && fact.value.owner === "taxpayer";
    if (federalWithholding !== undefined && (federalWithholding !== 0 || checksOwnWithholding)) {
      add(withholdingGroup(fact.value), { fact, amount: federalWithholding });
    }
  }
  return groups;
}

/*
 * For the document checks, "include cents when adding the amounts and round
 * off only the total" (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * Pay and its withholding still adjust the return by the printed rows, as
 * before. Joint payments are compared with the rounded amount claimed.
 */
const PRINTED_ROWS = new Set<ShareGroup>([
  "wages",
  "wageWithholding",
  "estimatedPayments",
  "selfEmploymentTax",
  "otherItems",
]);

function groupShare(
  group: ShareGroup,
  members: Member[],
  context: ContextState,
  estimatedPaid: number,
): GroupShare {
  if ("waits" in context) return { kind: "waits" };
  if ("gap" in context) return { kind: "gap", reason: context.gap };
  let own: number | undefined = 0;
  const ownAmounts: number[] = [];
  let share = 0;
  let hasSplit = false;
  for (const { fact, amount } of members) {
    const split = splitOf(fact.value, context);
    if ("missing" in split) return { kind: "waits" };
    if ("gap" in split) return { kind: "gap", reason: `${fact.key}: ${split.gap}.` };
    if (fact.value.amount !== 0 && split.fraction > 0 && split.fraction < 1) hasSplit = true;
    const row = PRINTED_ROWS.has(group)
      ? rowOf(fact.value.description, amount, split.fraction)
      : { a: amount, b: amount * split.fraction };
    if (fact.value.owner === undefined) own = undefined;
    if (fact.value.owner === "taxpayer" && own !== undefined) {
      own += row.a;
      // Keep each stated amount's precision. Two amounts with cents can sum to whole dollars.
      ownAmounts.push(amount);
    }
    share += row.b;
  }
  // Joint estimated tax has no owner: the filer's own payments are the stated payment facts.
  if (group === "estimatedPayments") own = estimatedPaid;
  const ownItems = own === undefined ? undefined : roundToPlaces(own, 2);
  return {
    kind: "amounts",
    taxpayerShare: roundToPlaces(share, 2),
    ownItems,
    ownAmounts,
    hasSplit,
  };
}

/*
 * Each whole-dollar statement allows half a dollar. Where Schedule B has
 * one row per statement (8958 lines 2 and 3), match cents first so a rounded
 * payer cannot cover an error on another. The rows need not be in order.
 * Grouped or adjusted amounts can only be checked by their net total.
 */
export function matchesOwnItems(
  share: GroupShare | undefined,
  amount: number,
  payers?: PayerAmount[],
): boolean {
  if (share?.kind !== "amounts" || share.ownItems === undefined) return false;
  const own = share.ownAmounts ?? [];
  const whole = own.filter(Number.isInteger);
  if (Math.abs(roundToPlaces(amount - share.ownItems, 2)) > whole.length * 0.5) return false;
  if (own.length < 2 || own.length !== payers?.length) return true;
  const papers = payers.flatMap(({ amount }) =>
    amount === undefined ? [] : [roundToPlaces(amount, 2)],
  );
  if (papers.length !== own.length || roundToPlaces(sum(...papers) - amount, 2) !== 0) return true;
  for (const stated of own) {
    if (Number.isInteger(stated)) continue;
    const i = papers.indexOf(roundToPlaces(stated, 2));
    if (i === -1) return false;
    papers.splice(i, 1);
  }
  papers.sort((left, right) => left - right);
  whole.sort((left, right) => left - right);
  return whole.every((value, i) => Math.abs(value - papers[i]!) <= 0.5);
}

export function form8958Shares(
  items: CommunityPropertyItemFact[],
  context: ContextState,
  estimatedPaid: number,
): Form8958Shares {
  return Object.fromEntries(
    [...membersByGroup(items)].map(([group, members]) => [
      group,
      groupShare(group, members, context, estimatedPaid),
    ]),
  );
}
