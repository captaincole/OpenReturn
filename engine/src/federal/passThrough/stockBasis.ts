/*
 * Form 7203 Part I, the shareholder's stock basis (irs-7203-inst-2025::sec::part-i::b01
 * to ::line-13::b01), in the order of the regulations: income and the excess
 * depletion, then distributions, then nondeductible expenses, then losses
 * (::basis-limitations::b02). basis.ts allocates the losses (lines 11 and 12)
 * between this part and Part II. Amounts are whole dollars.
 */

import type { K1HoldingFactValue, StockBasisAnswers } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import type { ItemType } from "./itemTypes.js";
import type { PassThroughItem } from "./items.js";

/* The Part I line 3 rows. */
export type IncreaseLine =
  "3a" | "3b" | "3c" | "3d" | "3e" | "3f" | "3g" | "3h" | "3i" | "3j" | "3k" | "3l" | "3m";

/* The Part I line an item's income goes to (irs-7203-inst-2025::sec::line-3::b01, ::line-3k::b01). */
export const INCREASE_LINES: Partial<Record<ItemType, IncreaseLine>> = {
  ordinary_business_income: "3a",
  net_rental_real_estate_income: "3b",
  other_net_rental_income: "3c",
  interest: "3d",
  ordinary_dividends: "3e",
  royalties: "3f",
  net_short_term_capital_gain: "3g",
  net_long_term_capital_gain: "3g",
  net_section_1231_gain: "3h",
  other_income: "3i",
  other_portfolio_income: "3i",
  tax_exempt_interest: "3k",
  other_tax_exempt_income: "3k",
};

/* Part I, lines 1 to 15. */
export interface StockBasisLines {
  line1: number;
  line2: number;
  increases: Partial<Record<IncreaseLine, number>>;
  line4: number;
  line5: number;
  line6: number;
  line7: number;
  line8a: number;
  line8b: number;
  line8c: number;
  line9: number;
  line10: number;
  line11: number;
  line12: number;
  line13: number;
  line14: number;
  line15: number;
  /* A Regulations section 1.1367-1(g) election is in effect (item E). */
  election: boolean;
  /* Under the election, the part of line 13 that lines 8a to 8c and last year's carryover moved there. */
  electionAmount: number;
}

/* Lines 1 to 10 and line 13: everything before the losses are allocated. */
export type StockBeforeLosses = Omit<StockBasisLines, "line11" | "line12" | "line14" | "line15">;

const positive = (item: PassThroughItem) => Math.abs(item.amount ?? 0);

export const totalOf = (items: PassThroughItem[], type: ItemType) =>
  roundDollars(sum(...items.filter((item) => item.type === type).map(positive)));

/* Part I line 3: each income item above 0 on its line, cents kept until the line. */
function itemIncreases(items: PassThroughItem[]): Partial<Record<IncreaseLine, number>> {
  const byLine = new Map<IncreaseLine, number[]>();
  for (const item of items) {
    const line = INCREASE_LINES[item.type];
    if (line === undefined || (item.amount ?? 0) <= 0) continue;
    byLine.set(line, [...(byLine.get(line) ?? []), item.amount ?? 0]);
  }
  return Object.fromEntries(
    [...byLine].map(([line, amounts]) => [line, roundDollars(sum(...amounts))]),
  );
}

/*
 * Lines 3j, 3l and 3m are the owner's answers: the excess depletion
 * (::line-3j::b01, from the K-1's box 15 code C information), the basis
 * increase of a credit recapture (sections 50(c)(2) and (5)), and other
 * increases. Line 3i adds the CFC inclusions of Schedule K-3 (::line-3i::b01,
 * ::b02) to the K-1's box 10 income. An answer of 0 or none leaves its line out.
 */
function statedIncreases(answers: StockBasisAnswers | undefined) {
  const stated = answers?.adjustments;
  const lines: Array<[IncreaseLine, number]> = [
    ["3i", roundDollars(stated?.cfcInclusions ?? 0)],
    ["3j", roundDollars(stated?.excessDepletion ?? 0)],
    ["3l", roundDollars(stated?.creditRecapture ?? 0)],
    ["3m", roundDollars(stated?.otherIncreases ?? 0)],
  ];
  return lines.filter(([, amount]) => amount > 0);
}

/* Part I line 3: the items' lines, each with the owner's stated amount for that line added. */
function allIncreases(items: PassThroughItem[], answers: StockBasisAnswers | undefined) {
  const fromItems = itemIncreases(items);
  const stated = statedIncreases(answers);
  const added = stated.map(([line, amount]) => [line, (fromItems[line] ?? 0) + amount]);
  return { ...fromItems, ...Object.fromEntries(added) } as Partial<Record<IncreaseLine, number>>;
}

/*
 * Lines 8a to 8c: box 16 code C (::line-8a::b01), the oil and gas depletion
 * claimed (::line-8b::b01) and the credits' basis reduction (::line-8c::b01).
 * Under the section 1.1367-1(g) election they are left blank and go on line
 * 13 with last year's carryover: "Leave lines 8a, 8b, and 8c blank if you
 * made an election ... enter this information on line 13"
 * (irs-7203-inst-2025::sec::line-6::b01, ::line-13::b01).
 */
function nondeductibleLines(items: PassThroughItem[], answers: StockBasisAnswers | undefined) {
  const stated = answers?.adjustments;
  const amounts = [
    totalOf(items, "nondeductible_expenses"),
    roundDollars(stated?.oilAndGasDepletion ?? 0),
    roundDollars(stated?.businessCreditReduction ?? 0),
  ];
  const election = answers?.section1367Election === true;
  const carried = roundDollars(answers?.carriedNondeductibleExpenses ?? 0);
  const [line8a, line8b, line8c] = election ? [0, 0, 0] : amounts;
  return {
    line8a,
    line8b,
    line8c,
    election,
    electionAmount: election ? sum(...amounts) + carried : 0,
    otherDecreases: roundDollars(stated?.otherDecreases ?? 0),
  };
}

/* Part I lines 1 to 10 and 13, from the holding, the Form 7203 answers and the K-1's items. */
export function stockBeforeLosses(
  owner: { holding?: K1HoldingFactValue; stockBasis?: StockBasisAnswers },
  start: number,
  items: PassThroughItem[],
): StockBeforeLosses {
  const line2 = roundDollars(owner.holding?.capitalContributions ?? 0);
  const increases = allIncreases(items, owner.stockBasis);
  const line4 = sum(...Object.values(increases));
  const line5 = start + line2 + line4;
  const line6 = totalOf(items, "distribution");
  const line7 = atLeast(0, line5 - line6);
  const { otherDecreases, ...nondeductible } = nondeductibleLines(items, owner.stockBasis);
  const line9 = nondeductible.line8a + nondeductible.line8b + nondeductible.line8c;
  return {
    line1: start,
    line2,
    increases,
    line4,
    line5,
    line6,
    line7,
    ...nondeductible,
    line9,
    line10: line7 === 0 ? 0 : atLeast(0, line7 - line9),
    line13: otherDecreases + nondeductible.electionAmount,
  };
}

/* Lines 11, 12, 14 and 15 once Part III and the debt restoration are known. */
export function stockAfterLosses(
  stock: StockBeforeLosses,
  line11: number,
  line12: number,
): StockBasisLines {
  const line14 = line11 + line12 + stock.line13;
  return { ...stock, line11, line12, line14, line15: atLeast(0, stock.line10 - line14) };
}
