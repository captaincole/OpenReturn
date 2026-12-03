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
}

export interface LiquidationDistributionFactValue {
  /* "MM/DD/YYYY": the date of this year's distribution (Form 8949 column (c)); the last one when several. */
  dateOfDistribution: string;
  /* This year's distribution completes the liquidation: the stock is redeemed or canceled. */
  finalDistribution: boolean;
  /* Every block the distribution was paid on (Pub. 550: divided by each block's share of the shares). */
  blocks: LiquidatedStockBlock[];
}

const ANSWER_CATEGORY = "capital_gains";
const ANSWER_SUFFIX = ".liquidation";

/* The answer's key for a Form 1099-DIV fact key (account.<slug>.dividends). */
export function makeLiquidationDistributionFactKey(dividendFactKey: string): string {
  return `${dividendFactKey}${ANSWER_SUFFIX}`;
}

/* account.<slug>.dividends.liquidation */
export function isLiquidationDistributionFactKey(key: string): boolean {
  const parts = key.split(".");
  return (
    parts.length === 4 &&
    parts[0] === "account" &&
    parts[1] !== "" &&
    parts[2] === "dividends" &&
    `.${parts[3]}` === ANSWER_SUFFIX
  );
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
    isAmount(fields.basis)
  );
}

function isAnswer(value: unknown): value is LiquidationDistributionFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  return (
    isText(fields.dateOfDistribution) &&
    typeof fields.finalDistribution === "boolean" &&
    Array.isArray(fields.blocks) &&
    fields.blocks.length > 0 &&
    fields.blocks.every(isBlock)
  );
}

/* The well-formed answer for a Form 1099-DIV fact, or undefined. */
export function liquidationDistributionAnswer(
  facts: ReadonlyArray<FactRow>,
  dividendFactKey: string,
): LiquidationDistributionFactValue | undefined {
  const key = makeLiquidationDistributionFactKey(dividendFactKey);
  const row = facts.find((each) => each.category === ANSWER_CATEGORY && each.key === key);
  return row !== undefined && isAnswer(row.value) ? row.value : undefined;
}
