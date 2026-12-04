/*
 * The shareholder's answer for a Form 1099-DIV with a liquidation distribution
 * in box 9 (cash) or box 10 (noncash, at its fair market value). The form
 * prints the distribution; the shareholder states the stock it was paid on.
 * "Any liquidating distribution you receive is not taxable to you until you
 * have recovered the basis of your stock" and "You can report a capital loss
 * only after you have received the final distribution in liquidation"
 * (irs-pub-550-2025::sec::liquidating-distributions::b01, b02). One answer per
 * Form 1099-DIV fact, keyed next to it.
 */

type FactRow = { key: string; value: unknown; category: string };

/* One block of the corporation's stock: shares bought at one time. */
export interface LiquidatedStockBlock {
  shares: number;
  /* "MM/DD/YYYY", as Form 8949 column (b) prints it. */
  dateAcquired: string;
  /* The block's basis left at the start of the year: its cost less earlier liquidating distributions. */
  basis: number;
  /*
   * The part of the form's distribution paid on this block, when the form
   * covers more than one stock (a consolidated statement). Absent: the block's
   * share of the shares (Pub. 550).
   */
  distribution?: number;
}

export interface LiquidationDistributionFactValue {
  /* "MM/DD/YYYY": the date of this year's distribution (Form 8949 column (c)); the last one when several. */
  dateOfDistribution: string;
  /* This year's distribution completes the liquidation: the stock is redeemed or canceled. */
  finalDistribution: boolean;
  /* Every block the distribution was paid on (Pub. 550: divided by each block's share of the shares). */
  blocks: LiquidatedStockBlock[];
}

/*
 * The shareholder's answer for a Form 1099-DIV with a nondividend distribution
 * in box 3: the same blocks. "Reduce your cost (or other basis) in a share by
 * the distributions allocable to such share. After you have recovered your
 * entire cost (or other basis) in a share, any later nondividend distribution
 * allocable to that share is taxable as a capital gain"
 * (irs-8949-inst-2025::sec::part-ii::b13; 26 U.S.C. 301(c)(2), (3)). Each
 * block's basis is the basis left before this year's box 3 distributions.
 */
export interface NondividendDistributionFactValue {
  /* "MM/DD/YYYY": the date of this year's distribution (Form 8949 column (c)); the last one when several. */
  dateOfDistribution: string;
  /* Every block the distribution was paid on. */
  blocks: LiquidatedStockBlock[];
}

const ANSWER_CATEGORY = "capital_gains";
const ANSWER_SUFFIX = ".liquidation";
const NONDIVIDEND_SUFFIX = ".nondividend";

/* The answer's key for a Form 1099-DIV fact key (account.<slug>.dividends). */
export function makeLiquidationDistributionFactKey(dividendFactKey: string): string {
  return `${dividendFactKey}${ANSWER_SUFFIX}`;
}

/* The box 3 answer's key for a Form 1099-DIV fact key (account.<slug>.dividends). */
export function makeNondividendDistributionFactKey(dividendFactKey: string): string {
  return `${dividendFactKey}${NONDIVIDEND_SUFFIX}`;
}

function isAnswerKey(key: string, suffix: string): boolean {
  const parts = key.split(".");
  return (
    parts.length === 4 &&
    parts[0] === "account" &&
    parts[1] !== "" &&
    parts[2] === "dividends" &&
    `.${parts[3]}` === suffix
  );
}

/* account.<slug>.dividends.liquidation */
export function isLiquidationDistributionFactKey(key: string): boolean {
  return isAnswerKey(key, ANSWER_SUFFIX);
}

/* account.<slug>.dividends.nondividend */
export function isNondividendDistributionFactKey(key: string): boolean {
  return isAnswerKey(key, NONDIVIDEND_SUFFIX);
}

const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isText = (value: unknown): boolean => typeof value === "string" && value !== "";

function isBlock(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  return (
    isAmount(fields.shares) &&
    (fields.shares as number) > 0 &&
    isText(fields.dateAcquired) &&
    isAmount(fields.basis) &&
    (fields.distribution === undefined || isAmount(fields.distribution))
  );
}

function hasDateAndBlocks(value: unknown): value is NondividendDistributionFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  return (
    isText(fields.dateOfDistribution) &&
    Array.isArray(fields.blocks) &&
    fields.blocks.length > 0 &&
    fields.blocks.every(isBlock)
  );
}

function isAnswer(value: unknown): value is LiquidationDistributionFactValue {
  return (
    hasDateAndBlocks(value) &&
    typeof (value as unknown as Record<string, unknown>).finalDistribution === "boolean"
  );
}

const answerRow = (facts: ReadonlyArray<FactRow>, key: string) =>
  facts.find((each) => each.category === ANSWER_CATEGORY && each.key === key);

/* The well-formed answer for a Form 1099-DIV fact, or undefined. */
export function liquidationDistributionAnswer(
  facts: ReadonlyArray<FactRow>,
  dividendFactKey: string,
): LiquidationDistributionFactValue | undefined {
  const row = answerRow(facts, makeLiquidationDistributionFactKey(dividendFactKey));
  return row !== undefined && isAnswer(row.value) ? row.value : undefined;
}

/* The well-formed box 3 answer for a Form 1099-DIV fact, or undefined. */
export function nondividendDistributionAnswer(
  facts: ReadonlyArray<FactRow>,
  dividendFactKey: string,
): NondividendDistributionFactValue | undefined {
  const row = answerRow(facts, makeNondividendDistributionFactKey(dividendFactKey));
  return row !== undefined && hasDateAndBlocks(row.value) ? row.value : undefined;
}
