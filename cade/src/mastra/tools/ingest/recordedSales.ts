/*
 * The sales of one 1099-B or 1099-DA call against the sales already on the
 * return. A long statement takes several calls, and each adds to the earlier
 * ones. So a sale that looks like a recorded one (isAlike) is one of three
 * things: the same sale sent again, a correction, or another lot. Only the
 * statement can tell the last two apart: the tool then records nothing and says
 * how to call again.
 */

import {
  isResavedTradeKey,
  makeForm8949BoxDecisionKey,
  parseTradeFact,
  type Form8949Box,
  type TradeFact,
  type TradeFactValue,
} from "@openreturn/engine/facts";
import { listDecisions } from "../../db/aiDecisions";
import type { Scope } from "../../db/appDb";
import { listFacts } from "../../db/taxFacts";
import { slugify } from "./ingestShared";

/* A sale of the call. Its trade holds the base id until it gets one no other sale has. */
export interface Sale {
  trade: TradeFactValue;
  box: Form8949Box;
  /* The id of the recorded sale it replaces. */
  correctsTradeId?: string;
}

/* A sale on the return, with the values its fact held before a correction. */
export interface SaleOnReturn extends TradeFact {
  earlier: TradeFactValue[];
}

/* The same with the value of its box decision. */
export interface RecordedSale extends SaleOnReturn {
  box: unknown;
}

/* "06/02/25" and "6/2/2025" are one day: two readings of a statement give one id. */
const dayOf = (date = ""): string => {
  const match = /^(\d{1,2})\/(\d{1,2})\/(?:20)?(\d{2})$/.exec(date.trim());
  if (!match) return slugify(date);
  const [, month, day, year] = match;
  return `20${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
};

const securityOf = (trade: Partial<TradeFactValue>): string =>
  slugify(trade.symbol || trade.cusip || trade.description || "");

/* The security, the sale date and the quantity: the id of the first such sale. */
export const baseTradeId = (trade: Partial<TradeFactValue>): string =>
  `${securityOf(trade)}-${dayOf(trade.dateSold)}-q${trade.quantity ?? "none"}`;

/* Every sale on the return, the oldest first. */
export async function salesOnReturn(scope: Scope): Promise<SaleOnReturn[]> {
  const newestFirst = await listFacts(scope, { category: "investment_income", limit: null });
  const sales = new Map<string, SaleOnReturn>();
  for (const sale of newestFirst.flatMap((fact) => parseTradeFact(fact) ?? [])) {
    const { key } = sale.sourceFact;
    const latest = sales.get(key);
    if (latest === undefined) sales.set(key, { ...sale, earlier: [] });
    else latest.earlier.push(sale.trade);
  }
  return [...sales.values()]
    .filter((sale) => !isResavedTradeKey(sale.sourceFact.key, sales))
    .reverse();
}

/* One row can be read once with a symbol or a quantity and once without: its amounts still show it. */
const sameAmounts = (one: TradeFactValue, other: TradeFactValue): boolean =>
  dayOf(one.dateSold) === dayOf(other.dateSold) &&
  one.proceeds === other.proceeds &&
  one.costBasis === other.costBasis;

/* The call's sale can be the recorded one, as it is or as it was before a correction. */
const isAlike = (recorded: SaleOnReturn, { trade }: Sale): boolean =>
  [recorded.trade, ...recorded.earlier].some(
    (each) => baseTradeId(each) === trade.tradeId || sameAmounts(each, trade),
  );

/*
 * The recorded sales of the account that a sale of the call can be: the ones it
 * is like, and the one it corrects. "J.P. Morgan" and "j-p-morgan" are one
 * account; its spelling in this call comes first, for a return that holds both.
 */
export function recordedSales(
  scope: Scope,
  onReturn: SaleOnReturn[],
  slug: string,
  sales: Sale[],
): Promise<RecordedSale[]> {
  const candidates = onReturn
    .filter(
      (each) =>
        slugify(each.accountSlug) === slugify(slug) &&
        sales.some((sale) => sale.correctsTradeId === each.tradeId || isAlike(each, sale)),
    )
    .sort((one, other) => Number(other.accountSlug === slug) - Number(one.accountSlug === slug));
  return Promise.all(
    candidates.map(async (sale) => {
      const decisionKey = makeForm8949BoxDecisionKey(sale.trade.tradeId);
      const [box] = await listDecisions(scope, { decisionKey, limit: 1 });
      return { ...sale, box: box?.decision };
    }),
  );
}

/*
 * What makes two rows one sale. The name, the CUSIP and the format of a date
 * can differ between two readings of one row, and a blank box can be read as 0.
 */
const figuresOf = ({
  trade,
  box,
}: Pick<RecordedSale, "trade" | "box">): Record<string, unknown> => ({
  ...trade,
  box,
  security: securityOf(trade),
  dateAcquired: dayOf(trade.dateAcquired),
  dateSold: dayOf(trade.dateSold),
  adjustmentCode: trade.adjustmentCode || undefined,
  /* 0 next to a code is an amount: some codes need one (zeroAmountAllowed in the engine). */
  adjustmentAmount: trade.adjustmentCode
    ? trade.adjustmentAmount
    : trade.adjustmentAmount || undefined,
  federalIncomeTaxWithheld: trade.federalIncomeTaxWithheld || undefined,
  tradeId: undefined,
  description: undefined,
  cusip: undefined,
  symbol: undefined,
});

/* "proceeds 3000 recorded, 3100 in this call" for each figure that differs; empty for one and the same sale. */
function differences(recorded: Pick<RecordedSale, "trade" | "box">, sale: Sale): string {
  const [before, now] = [figuresOf(recorded), figuresOf(sale)];
  const text = (figure: unknown) => (figure === undefined ? "blank" : String(figure));
  return Object.keys({ ...before, ...now })
    .filter((field) => before[field] !== now[field])
    .map((field) => `${field} ${text(before[field])} recorded, ${text(now[field])} in this call`)
    .join("; ");
}

/* The call's sale is what the recorded one was before a correction. No record keeps which box that was. */
const wasReplaced = (recorded: SaleOnReturn, sale: Sale): boolean =>
  recorded.earlier.some((trade) => differences({ trade, box: sale.box }, sale) === "");

const withoutAdjustment = <Row extends { trade: TradeFactValue }>(row: Row): Row => ({
  ...row,
  trade: {
    ...row.trade,
    adjustmentCode: undefined,
    adjustmentAmount: undefined,
    federalIncomeTaxWithheld: undefined,
  },
});

/*
 * Only the adjustment or the withholding differs: another lot, or the recorded
 * row read again. Earlier versions kept no wash sale amount and no withholding.
 */
const differsInAdjustment = (recorded: RecordedSale, sale: Sale): boolean =>
  differences(withoutAdjustment(recorded), withoutAdjustment(sale)) === "";

/* The recorded sales that the call corrects, by id. */
function correctedSales(sales: Sale[], recorded: RecordedSale[]): Map<string, RecordedSale> {
  const ids = sales.flatMap((sale) => sale.correctsTradeId ?? []);
  const corrected = new Map<string, RecordedSale>();
  const wrong = ids.filter((id) => {
    const sale = recorded.find((each) => each.tradeId === id);
    if (sale === undefined || corrected.has(id)) return true;
    corrected.set(id, sale);
    return false;
  });
  if (wrong.length === 0) return corrected;
  throw new Error(
    `Nothing was recorded. correctsTradeId takes the id of a recorded sale of this account, and each id once: check ${wrong.join(", ")}. ${WHERE_IDS_ARE}`,
  );
}

const WHERE_IDS_ARE =
  'An earlier call returned it in tradeIds. list-ai-decisions, decisionKey decisions.scope.has_reportable_sales, shows it too: it is what follows ".trades." in each of supportingFactKeys.';

const HOW_TO_CALL_AGAIN = `Read the statement again, then call again. For each sale above:
- It is recorded and right: leave it out.
- It corrects the recorded sale: add correctsTradeId with the recorded id to it.
- It is another sale, which the statement lists besides the recorded one: pass additionalLots: true. When the rows have the same amounts (but for an adjustment or tax withheld), or the recorded one was replaced since, send all of them in that call, the recorded one too.
- It is a sale in another account of the same broker: send that account's sales with an accountSlug of its own.
Any other sale of this call counts as new. If it is a recorded sale whose security, sale date or quantity was wrong, add correctsTradeId with that sale's id to it.`;

/*
 * The recorded sale that each sale of the call is or corrects, or undefined for
 * a sale to add. One for one: two identical rows of a call are two sales. A
 * recorded sale is never added again, so a call that comes twice counts once.
 * Throws when a call that adds a sale also has one like a recorded sale, unless
 * the caller says that the statement lists both (additionalLots). That does not
 * cover a sale corrected since, for the same call can come again after a
 * correction, nor one that differs only in its adjustment or withholding.
 */
export function matchSales(
  sales: Sale[],
  recorded: RecordedSale[],
  additionalLots: boolean,
): (RecordedSale | undefined)[] {
  const corrected = correctedSales(sales, recorded);
  const others = recorded.filter((each) => corrected.get(each.tradeId) !== each);
  const left = [...others];
  const matches = sales.map((sale) => {
    if (sale.correctsTradeId !== undefined) return corrected.get(sale.correctsTradeId);
    const index = left.findIndex((each) => differences(each, sale) === "");
    return index < 0 ? undefined : left.splice(index, 1)[0];
  });
  if (!matches.includes(undefined)) return matches;

  const alike = sales.flatMap((sale, i) => {
    if (sale.correctsTradeId !== undefined) return [];
    const unmatched = matches[i] ? [] : left;
    const replaced = unmatched.find((each) => wasReplaced(each, sale));
    const reread = replaced ?? unmatched.find((each) => differsInAdjustment(each, sale));
    if (additionalLots && reread === undefined) return [];
    const lots = others.filter((each) => isAlike(each, sale));
    const first = matches[i] ?? reread ?? lots[0];
    if (first === undefined) return [];
    const { description, dateSold } = sale.trade;
    const more = lots.length > 1 ? `, one of ${lots.length} such sales` : "";
    const since = replaced ? ", replaced since" : "";
    return `- "${description}" sold ${dateSold}: recorded as ${first.tradeId}${more}${since} (${differences(first, sale) || "the same amounts"}).`;
  });
  if (alike.length === 0) return matches;
  throw new Error(
    ["Nothing was recorded. The return already has:", ...alike, HOW_TO_CALL_AGAIN].join("\n"),
  );
}

/*
 * Two readings of one statement can give its account two slugs. A sale to add
 * that looks like one of another account (isAlike) is most likely that sale:
 * two accounts seldom sell alike.
 */
export function throwIfInOtherAccount(sales: Sale[], onReturn: SaleOnReturn[], slug: string): void {
  const others = onReturn.filter((each) => slugify(each.accountSlug) !== slugify(slug));
  const found = sales.flatMap((sale) => {
    const same = others.find((each) => isAlike(each, sale));
    if (same === undefined) return [];
    const { description, dateSold } = sale.trade;
    const { tradeId, accountSlug, trade } = same;
    const differs = differences({ trade, box: sale.box }, sale) || "the same amounts";
    return `- "${description}" sold ${dateSold}: recorded as ${tradeId} of the account ${accountSlug} (${differs}).`;
  });
  if (found.length === 0) return;
  throw new Error(
    [
      `Nothing was recorded. This call is for the account ${slug}, and another account on the return has sales like these:`,
      ...found,
      "If this is the same statement, use that account's accountSlug: leave out the sales that are recorded and right, and give a corrected one its correctsTradeId. If this account made these sales too, call again with additionalLots: true.",
    ].join("\n"),
  );
}

export const repeatedSalesNote = (tradeIds: string[]): string =>
  `Already recorded with the same amounts, so each still counts once: ${tradeIds.join(", ")}. If the statement lists one of these sales more than once, send all of its identical rows in one call with additionalLots: true.`;
