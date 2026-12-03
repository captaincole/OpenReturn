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
 * (2b), dividends (3a, 3b), the Schedule 1 income of Form 8958 lines 4, 5 and 8
 * (line 8), capital gains (7a), pensions (5b), social security (6a, 6b), the
 * self-employment tax (lines 10 and 23), joint estimated tax (26) and the
 * other items of line 12 (line 9, the first line an item of unknown kind can
 * reach).
 */

import type {
  CommunityPropertyItemFact,
  CommunityPropertyItemFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ContextState } from "./form.js";
import { rowOf, splitOf, withholdingRow, type Form8958Row } from "./lines.js";

export type ShareGroup =
  | "wages"
  | "wageWithholding"
  | "otherWithholding"
  | "interest"
  | "dividends"
  | "scheduleOneIncome"
  | "capitalGain"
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
  | { kind: "amounts"; taxpayerShare: number; ownItems: number | undefined };

export type Form8958Shares = Partial<Record<ShareGroup, GroupShare>>;

const LINE_GROUP: Record<CommunityPropertyItemFactValue["line"], ShareGroup> = {
  wages: "wages",
  interest: "interest",
  dividends: "dividends",
  state_income_tax_refund: "scheduleOneIncome",
  self_employment_income: "scheduleOneIncome",
  capital_gain_or_loss: "capitalGain",
  pension: "pension",
  rents_royalties_partnerships_estates_trusts: "scheduleOneIncome",
  self_employment_tax: "selfEmploymentTax",
  other: "otherItems",
};

function incomeGroup(item: CommunityPropertyItemFactValue): ShareGroup {
  if (item.kind === "social_security") return "socialSecurity";
  if (item.kind === "joint_estimated_tax_payments") return "estimatedPayments";
  return LINE_GROUP[item.line];
}

const withholdingGroup = (item: CommunityPropertyItemFactValue): ShareGroup =>
  item.line === "wages" ? "wageWithholding" : "otherWithholding";

interface Member {
  fact: CommunityPropertyItemFact;
  makeRow: (fraction: number) => Form8958Row;
}

function membersByGroup(items: CommunityPropertyItemFact[]): Map<ShareGroup, Member[]> {
  const groups = new Map<ShareGroup, Member[]>();
  const add = (group: ShareGroup, member: Member) =>
    groups.set(group, [...(groups.get(group) ?? []), member]);
  for (const fact of items) {
    const { description, amount, federalWithholding } = fact.value;
    add(incomeGroup(fact.value), {
      fact,
      makeRow: (fraction) => rowOf(description, amount, fraction),
    });
    if ((federalWithholding ?? 0) === 0) continue;
    add(withholdingGroup(fact.value), {
      fact,
      makeRow: (fraction) => withholdingRow(description, federalWithholding ?? 0, fraction),
    });
  }
  return groups;
}

/* Column A of the filer's own items; undefined when an item names no owner. */
function ownColumnA(rows: Array<{ member: Member; row: Form8958Row }>): number | undefined {
  if (rows.some(({ member }) => member.fact.value.owner === undefined)) return undefined;
  const own = rows.filter(({ member }) => member.fact.value.owner === "taxpayer");
  return sum(...own.map(({ row }) => row.a));
}

function groupShare(
  group: ShareGroup,
  members: Member[],
  context: ContextState,
  estimatedPaid: number,
): GroupShare {
  if ("waits" in context) return { kind: "waits" };
  if ("gap" in context) return { kind: "gap", reason: context.gap };
  const rows: Array<{ member: Member; row: Form8958Row }> = [];
  for (const member of members) {
    const split = splitOf(member.fact.value, context);
    if ("missing" in split) return { kind: "waits" };
    if ("gap" in split) return { kind: "gap", reason: `${member.fact.key}: ${split.gap}.` };
    rows.push({ member, row: member.makeRow(split.fraction) });
  }
  const taxpayerShare = sum(...rows.map(({ row }) => row.b));
  // Joint estimated tax has no owner: the filer's own payments are the stated payment facts.
  const ownItems = group === "estimatedPayments" ? estimatedPaid : ownColumnA(rows);
  return { kind: "amounts", taxpayerShare, ownItems };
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
