/*
 * Part III: "Enter the following items for your total assets reported in Part
 * V or Part VI and the schedule, form, or return on which you reported the
 * items" (irs-8938-inst-2025::sec::part-iii::b01). The engine reads each item
 * from the return's own income facts on the asset's account slug, so the
 * amount is the one the return reports.
 */

import {
  makeDividendFactKey,
  makeInterestFactKey,
  makeMiscIncomeFactKey,
  makeSection1256StatementFactKey,
  type ChildAssetIncome,
  type DividendFactValue,
  type Form8949Box,
  type InterestFactValue,
  type MiscIncomeFactValue,
  type Section1256StatementFactValue,
} from "../../facts/index.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../incomeInDollars.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { aggregateProfitOrLoss } from "../6781/lines.js";

export const TAX_ITEMS = [
  "interest",
  "dividends",
  "royalties",
  "otherIncome",
  "gains",
  "deductions",
  "credits",
] as const;
export type TaxItem = (typeof TAX_ITEMS)[number];

/* One asset's tax items: cents kept, except gains (each Form 8949 row is whole dollars). */
export interface AssetTaxItems {
  amounts: Partial<Record<TaxItem, number>>;
  /*
   * The items that wait: gains for a sale whose basis or exchange rate is not
   * known yet (with Form 8949), and the items of a 1099-INT or 1099-DIV fact
   * that waits for its exchange rate (incomeInDollars.ts).
   */
  waiting: TaxItem[];
  /* The Schedule D lines that carry the gains: "10", "13". */
  scheduleDLines: string[];
  /* Why an item cannot be figured, by item. */
  gaps: Partial<Record<TaxItem, string>>;
  /* A child's asset: its items are on Form 8814, not on the parent's own lines. */
  onForm8814?: boolean;
}

/* The Schedule D line that takes each Form 8949 box's totals (the printed lines 1b to 10; schedule-d/bindings.ts BOX_LINES). */
const SCHEDULE_D_LINE: Record<Form8949Box, string> = {
  "partI.boxA": "1b",
  "partI.boxG": "1b",
  "partI.boxB": "2",
  "partI.boxH": "2",
  "partI.boxC": "3",
  "partI.boxI": "3",
  "partII.boxD": "8b",
  "partII.boxJ": "8b",
  "partII.boxE": "9",
  "partII.boxK": "9",
  "partII.boxF": "10",
  "partII.boxL": "10",
};
/* Capital gain distributions (Form 1099-DIV box 2a) go on Schedule D line 13. */
const DISTRIBUTIONS_LINE = "13";
/*
 * Form 6781 lines 8 and 9 go on Schedule D lines 4 and 11
 * (irs-6781-form-2025::sec::line-8::b01, face-part-i::b01).
 */
const SECTION_1256_LINES = ["4", "11"];

/*
 * The account's section 1256 contracts: its 1099-B boxes 8 to 11, Form 6781
 * line 1's row for the account, in whole dollars (federal/6781/lines.ts).
 */
function section1256Of(inputs: ResolverInputs, accountSlug: string) {
  const key = makeSection1256StatementFactKey(accountSlug);
  const statement = factValue<Section1256StatementFactValue>(inputs, key);
  if (statement === undefined) return { gain: undefined, lines: [] };
  return { gain: roundDollars(aggregateProfitOrLoss(statement)), lines: SECTION_1256_LINES };
}

const ROYALTIES_GAP =
  "A foreign asset's 1099-MISC box 2 royalties: the engine has no route for them to Schedule E, so Part III cannot name where they are reported.";
const BUSINESS_GAP =
  "A foreign asset's 1099-MISC pays a business: its income is in Schedule C gross receipts, which Part III would have to split by asset.";

const factValue = <T>(inputs: ResolverInputs, key: string): T | undefined =>
  inputs.factByKey.get(key) as T | undefined;

/* The 1099-B sales of the account: each Form 8949 row's gain, (h) = rounded (d) − rounded (e) + (g). */
function gainsOf(inputs: ResolverInputs, accountSlug: string) {
  const prefix = `account.${accountSlug}.trades.`;
  const tradeIds = new Set(
    inputs.facts
      .filter((row) => row.category === "investment_income" && row.key.startsWith(prefix))
      .map((row) => row.key.slice(prefix.length)),
  );
  const sales = inputs.trades.boxed.filter((boxed) => tradeIds.has(boxed.trade.tradeId));
  const wait = sales.some((sale) => sale.basis === undefined || sale.waitsForRate === true);
  const rows = sales.map((sale) =>
    sum(
      roundDollars(sale.trade.proceeds),
      -roundDollars(sale.basis ?? 0),
      roundDollars(sale.trade.adjustmentAmount ?? 0),
    ),
  );
  const lines = sales.map((sale) => SCHEDULE_D_LINE[sale.box]);
  const gap = sales.find((sale) => sale.rateGap !== undefined)?.rateGap;
  return { rows, wait, lines, gap };
}

/* An income fact that cannot be converted to dollars (incomeInDollars.ts) makes its items gaps. */
function rateGaps(
  interest: InterestFactValue | undefined,
  dividends: DividendFactValue | undefined,
  saleGap: string | undefined,
  gaps: AssetTaxItems["gaps"],
): void {
  const mark = (gap: string | undefined, items: readonly TaxItem[]) => {
    if (gap !== undefined) for (const item of items) gaps[item] ??= gap;
  };
  mark(exchangeRateGap(interest), ["interest", "deductions", "credits"]);
  mark(exchangeRateGap(dividends), ["dividends", "gains", "credits"]);
  mark(saleGap, ["gains"]);
}

function miscItems(misc: MiscIncomeFactValue | undefined, gaps: AssetTaxItems["gaps"]) {
  if (misc === undefined) return { royalties: undefined, otherIncome: undefined };
  if (misc.businessId !== undefined) {
    gaps.royalties = BUSINESS_GAP;
    gaps.otherIncome = BUSINESS_GAP;
  } else if ((misc.box2 ?? 0) !== 0) {
    gaps.royalties = ROYALTIES_GAP;
  }
  return { royalties: misc.box2, otherIncome: misc.box3 };
}

/*
 * The items of one asset:
 * - interest: Schedule B line 1's amount for the payer, 1099-INT boxes 1 and 3;
 * - dividends: 1099-DIV box 1a (Schedule B line 5);
 * - royalties and other income: 1099-MISC boxes 2 and 3 (Schedule 1 line 8z for box 3);
 * - gains (losses): each Form 8949 row of the account's sales, box 2a
 *   capital gain distributions (Schedule D line 13), and the account's section
 *   1256 contracts (Form 6781, then Schedule D lines 4 and 11);
 * - deductions: 1099-INT box 2, the early withdrawal penalty (Schedule 1 line 18);
 * - credits: the foreign tax paid, 1099-INT box 6 and 1099-DIV box 7. The
 *   bindings print it only when Schedule 3 line 1 claims the credit.
 */
export function assetTaxItems(inputs: ResolverInputs, accountSlug: string): AssetTaxItems {
  const interest = factValue<InterestFactValue>(inputs, makeInterestFactKey(accountSlug));
  const dividends = factValue<DividendFactValue>(inputs, makeDividendFactKey(accountSlug));
  const misc = factValue<MiscIncomeFactValue>(inputs, makeMiscIncomeFactKey(accountSlug));
  const gaps: AssetTaxItems["gaps"] = {};
  const { royalties, otherIncome } = miscItems(misc, gaps);
  const sales = gainsOf(inputs, accountSlug);
  rateGaps(interest, dividends, sales.gap, gaps);
  const distributions = dividends?.box2a;
  const contracts = section1256Of(inputs, accountSlug);
  const scheduleDLines = [
    ...sales.lines,
    ...contracts.lines,
    ...(distributions ? [DISTRIBUTIONS_LINE] : []),
  ];
  return {
    amounts: {
      interest: sumOrBlank(interest?.box1, interest?.box3),
      dividends: dividends?.box1a,
      royalties,
      otherIncome,
      gains: sumOrBlank(...sales.rows, roundDollars(distributions), contracts.gain),
      deductions: interest?.box2,
      credits: sumOrBlank(interest?.box6, dividends?.box7),
    },
    waiting: waitingItems(sales.wait, interest, dividends),
    scheduleDLines: [...new Set(scheduleDLines)],
    gaps,
  };
}

/* The items a child's asset reports on Form 8814: lines 1a, 2a and 3. */
const FORM_8814_ITEMS: readonly TaxItem[] = ["interest", "dividends", "gains"];

/*
 * A child's asset on a Form 8814 return: its part of the child's Form 8814
 * amounts (ChildAssetIncome). The items wait while that part is not stated.
 */
export function childAssetTaxItems(income: ChildAssetIncome | undefined): AssetTaxItems {
  const common = { scheduleDLines: [], gaps: {}, onForm8814: true };
  if (income === undefined) return { ...common, amounts: {}, waiting: [...FORM_8814_ITEMS] };
  return {
    ...common,
    amounts: {
      interest: income.interest,
      dividends: income.ordinaryDividends,
      gains: roundDollars(income.capitalGainDistributions),
    },
    waiting: [],
  };
}

function waitingItems(
  salesWait: boolean,
  interest: InterestFactValue | undefined,
  dividends: DividendFactValue | undefined,
): TaxItem[] {
  const waiting: TaxItem[] = [
    ...(salesWait ? (["gains"] as const) : []),
    ...(waitsForExchangeRate(interest) ? (["interest", "deductions", "credits"] as const) : []),
    ...(waitsForExchangeRate(dividends) ? (["dividends", "gains", "credits"] as const) : []),
  ];
  return [...new Set(waiting)];
}

/* The items of the asset other than 0, with none waiting and no gap; undefined otherwise. */
function settledItems(items: AssetTaxItems): TaxItem[] | undefined {
  if (items.waiting.length > 0 || Object.keys(items.gaps).length > 0) return undefined;
  return TAX_ITEMS.filter((item) => (items.amounts[item] ?? 0) !== 0);
}

/* "No tax item reported in Part III with respect to this asset" (lines 22d and 31d). */
export function hasNoTaxItem(items: AssetTaxItems): boolean {
  return settledItems(items)?.length === 0;
}

/*
 * The asset's only item is the foreign tax paid. Part III prints credits only
 * when Schedule 3 line 1 claims the credit, so lines 22d and 31d then follow
 * the claimed credit (pageTwo.ts).
 */
export function hasOnlyCredits(items: AssetTaxItems): boolean {
  const settled = settledItems(items);
  return settled?.length === 1 && settled[0] === "credits";
}

/* One category's line (13 or 14) for each item: the assets' amounts added, cents kept. */
export interface CategoryItems {
  totals: Partial<Record<TaxItem, number>>;
  waiting: TaxItem[];
  scheduleDLines: string[];
  gaps: Partial<Record<TaxItem, string>>;
  /* The items with an amount from the parent's own assets (the return's own lines). */
  ownItems: TaxItem[];
  /* The items with an amount from a child's asset (Form 8814's lines). */
  form8814Items: TaxItem[];
}

/* The items with an amount other than 0 in any of the assets. */
const itemsWithAmount = (assets: ReadonlyArray<AssetTaxItems>): TaxItem[] =>
  TAX_ITEMS.filter((item) => assets.some((asset) => (asset.amounts[item] ?? 0) !== 0));

/*
 * A row prints when an asset reports the item, even when the assets' amounts
 * net to 0: a gain and a loss that offset are both on the return, so the row
 * gives $0 and where they are (part-iii::b01; 26 CFR 1.6038D-4(a)(8)).
 */
export function categoryItems(assets: ReadonlyArray<AssetTaxItems>): CategoryItems {
  const reported = itemsWithAmount(assets);
  const totals: Partial<Record<TaxItem, number>> = {};
  for (const item of reported) {
    totals[item] = sum(...assets.map((asset) => asset.amounts[item]));
  }
  return {
    totals,
    waiting: [...new Set(assets.flatMap((asset) => asset.waiting))],
    scheduleDLines: [...new Set(assets.flatMap((asset) => asset.scheduleDLines))],
    gaps: Object.assign({}, ...assets.map((asset) => asset.gaps)),
    ownItems: itemsWithAmount(assets.filter((asset) => asset.onForm8814 !== true)),
    form8814Items: itemsWithAmount(assets.filter((asset) => asset.onForm8814 === true)),
  };
}
