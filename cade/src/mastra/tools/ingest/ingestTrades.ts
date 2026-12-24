import {
  makeForm8949BoxDecisionKey,
  makeTradeFactKey,
  type Form8949Box,
  type TradeFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { recordFactsAndDecisions, type AIDecision } from "../../db/aiDecisions";
import { inTurn } from "../../db/inTurn";
import type { IngestCtx } from "./ingestShared";
import {
  baseTradeId,
  matchSales,
  recordedSales,
  repeatedSalesNote,
  salesOnReturn,
  throwIfInOtherAccount,
  type Sale,
  type SaleOnReturn,
} from "./recordedSales";
import { adjustmentWithWashSale, washSaleRefusal } from "./washSale";

export const TradeInputSchema = z.object({
  description: z.string().describe("Security or digital asset description, e.g. 'APPLE INC'"),
  cusip: z.string().optional(),
  symbol: z.string().optional().describe("Ticker or token symbol"),
  quantity: z
    .number()
    .optional()
    .describe(
      "Number of shares or units. Omit when box 1a prints none; the engine then asks for it.",
    ),
  dateAcquired: z
    .string()
    .optional()
    .describe("MM/DD/YY as printed, or 'VARIOUS' when the form prints VARIOUS. Omit when blank."),
  dateSold: z.string().describe("MM/DD/YY as printed"),
  proceeds: z.number(),
  costBasis: z
    .number()
    .optional()
    .describe(
      "The Basis column as printed, including supplemental basis on a noncovered sale. Omit only when the column is blank. Never pass 0 for a blank.",
    ),
  notStock: z
    .boolean()
    .optional()
    .describe(
      "True when the property sold is not stock or a fund share (a bond, an option, other property). Form 8949 then prints the description with no share count. Omit for stock.",
    ),
  adjustmentCode: z.string().optional().describe("Form 8949 column (f) code, if present"),
  adjustmentAmount: z.number().optional(),
  contingentPaymentDebt: z
    .boolean()
    .optional()
    .describe(
      "True when Form 1099-B box 2 (or 1099-DA box 6) Ordinary is checked for a taxable contingent payment debt instrument subject to the noncontingent bond method (code O moves to interest income or ordinary loss). Omit otherwise.",
    ),
  washSaleLossDisallowed: z.number().optional(),
  federalIncomeTaxWithheld: z.number().optional(),
  term: z
    .enum(["short_term", "long_term", "unknown"])
    .describe(
      "Holding period. Read this from the section header or term checkbox on the PDF: 'Long Term' / 'Short Term' / 'Unknown Term'. Don't compute it from dates — trust what the broker reported.",
    ),
  basisReported: z
    .boolean()
    .describe(
      "True for 'Covered Securities' (basis reported to IRS), false for 'Noncovered Securities'. Read from the section header.",
    ),
  correctsTradeId: z
    .string()
    .optional()
    .describe(
      "Only when this sale corrects a recorded one (a statement marked CORRECTED, a row read wrong): the trade id of that sale, as an earlier call returned it. This sale then replaces it.",
    ),
});
export type TradeInput = z.infer<typeof TradeInputSchema>;

interface IngestTradesOptions {
  digitalAsset: boolean;
  /* The statement lists the call's sales besides recorded ones they look like (recordedSales.ts). */
  additionalLots?: boolean;
}

interface IngestedTrades {
  /* One for each sale of the call, in its order. */
  tradeIds: string[];
  factsWritten: number;
  decisionsWritten: number;
  /* The sales of the call that the return already had. */
  note?: string;
}

/*
 * Two lots of the same security sold the same day in the same quantity share a
 * base id; the second and later ones take a -2, -3 suffix so each lot keeps its
 * own fact. `used` holds the ids of every account on the return: the Form 8949
 * box decision has the trade id in its key, and no account.
 */
export const uniqueTradeId = (base: string, used: ReadonlySet<string>): string => {
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
};

/* Unknown term falls back to the short-term boxes (the conservative rate). */
const boxFor = (
  term: TradeInput["term"],
  basisReported: boolean,
  digitalAsset: boolean,
): Form8949Box => {
  const longTerm = term === "long_term";
  if (digitalAsset) {
    if (longTerm) return basisReported ? "partII.boxJ" : "partII.boxK";
    return basisReported ? "partI.boxG" : "partI.boxH";
  }
  if (longTerm) return basisReported ? "partII.boxD" : "partII.boxE";
  return basisReported ? "partI.boxA" : "partI.boxB";
};

const termLabel = (term: TradeInput["term"]): string =>
  term === "long_term" ? "long-term" : term === "short_term" ? "short-term" : "unknown-term";

/* The sale as the return keeps it, with its base id. */
function saleOf(input: TradeInput, digitalAsset: boolean): Sale {
  const box = boxFor(input.term, input.basisReported, digitalAsset);
  const trade: TradeFactValue = {
    tradeId: baseTradeId(input),
    description: input.description,
    cusip: input.cusip,
    symbol: input.symbol,
    quantity: input.quantity,
    dateAcquired: input.dateAcquired,
    dateSold: input.dateSold,
    proceeds: input.proceeds,
    costBasis: input.costBasis,
    /* placeSales refuses a sale whose wash sale cannot be netted. */
    ...adjustmentWithWashSale(input, box),
    federalIncomeTaxWithheld: input.federalIncomeTaxWithheld,
    ...(input.notStock === true && { noShareCount: true }),
    ...(input.contingentPaymentDebt === true && { contingentPaymentDebt: true }),
  };
  return { trade, box, correctsTradeId: input.correctsTradeId || undefined };
}

interface PlacedSale {
  input: TradeInput;
  tradeId: string;
  factKey: string;
  /* Its own tradeId names the box decision (boxIdOf). */
  trade: TradeFactValue;
  box: Form8949Box;
  /* The return already has it with the same figures. */
  repeated: boolean;
}

const rowOf = (ctx: IngestCtx) => ({
  id: crypto.randomUUID(),
  userId: ctx.userId,
  filingId: ctx.filingId,
  taxYear: ctx.year,
});

/* The box decision skips the grounding review: the broker classified the sale, not Cade. */
function boxDecision(
  ctx: IngestCtx,
  { input, factKey, trade, box }: PlacedSale,
  form: string,
): AIDecision {
  return {
    ...rowOf(ctx),
    decisionKey: makeForm8949BoxDecisionKey(trade.tradeId),
    decision: box,
    rationale:
      `${form} reports a ${termLabel(input.term)} ` +
      `${input.basisReported ? "covered" : "noncovered"} sale → Form 8949 ${box}.`,
    supportingFactKeys: [factKey],
    confidence: "high",
    sourceNote: `Auto-classified during ${form} ingest (broker-reported section)`,
  };
}

function scopeDecision(
  ctx: IngestCtx,
  decisionKey: string,
  rationale: string,
  supportingFactKeys: string[],
): AIDecision {
  return {
    ...rowOf(ctx),
    decisionKey,
    decision: true,
    rationale,
    supportingFactKeys,
    confidence: "high",
    sourceNote: "Auto-recorded during 1099 ingest",
  };
}

/*
 * The id in a corrected sale's value, which names its Form 8949 box decision.
 * Earlier versions gave the sales of two brokers one id, and so one box: the
 * corrected one then takes an id of its own. Its fact key stays.
 */
function boxIdOf(match: SaleOnReturn, onReturn: SaleOnReturn[], used: ReadonlySet<string>): string {
  const { tradeId } = match.trade;
  const sharesIt = onReturn.filter((sale) => sale.trade.tradeId === tradeId).length > 1;
  return sharesIt ? uniqueTradeId(tradeId, used) : tradeId;
}

/* Gives each sale of the call its fact: the recorded one it is or corrects, else a new one. */
async function placeSales(
  ctx: IngestCtx,
  slug: string,
  trades: TradeInput[],
  { digitalAsset, additionalLots }: IngestTradesOptions,
): Promise<PlacedSale[]> {
  const sales = trades.map((trade) => saleOf(trade, digitalAsset));
  const refusals = trades.flatMap((trade, i) => washSaleRefusal(trade, sales[i].box) ?? []);
  if (refusals.length > 0) throw new Error(["Nothing was recorded.", ...refusals].join("\n"));
  const onReturn = await salesOnReturn(ctx.scope);
  const recorded = await recordedSales(ctx.scope, onReturn, slug, sales);
  const matches = matchSales(sales, recorded, additionalLots === true);
  const added = sales.filter((_, i) => matches[i] === undefined);
  if (!additionalLots) throwIfInOtherAccount(added, onReturn, slug);
  const used = new Set(onReturn.flatMap((sale) => [sale.tradeId, sale.trade.tradeId]));
  return sales.map(({ trade, box, correctsTradeId }, i) => {
    const match = matches[i];
    const boxId = match ? boxIdOf(match, onReturn, used) : uniqueTradeId(trade.tradeId, used);
    used.add(boxId);
    const tradeId = match?.tradeId ?? boxId;
    return {
      input: trades[i],
      tradeId,
      factKey: match?.sourceFact.key ?? makeTradeFactKey(slug, tradeId),
      trade: { ...trade, tradeId: boxId },
      box,
      repeated: match !== undefined && correctsTradeId === undefined,
    };
  });
}

async function ingestInTurn(
  ctx: IngestCtx,
  slug: string,
  trades: TradeInput[],
  payerName: string,
  opts: IngestTradesOptions,
): Promise<IngestedTrades> {
  const placed = await placeSales(ctx, slug, trades, opts);
  const tradeIds = placed.map((sale) => sale.tradeId);
  const repeatedIds = tradeIds.filter((_, i) => placed[i].repeated);
  const note = repeatedIds.length > 0 ? repeatedSalesNote(repeatedIds) : undefined;
  const form = opts.digitalAsset ? "1099-DA" : "1099-B";
  /*
   * A sale that the return already has is written again under its own key, and
   * still counts once. The desktop removes a document with the rows that its
   * reading wrote: a second copy of the statement then keeps the sales.
   */
  const facts = placed.map(({ factKey, trade }) => ({
    ...rowOf(ctx),
    category: "investment_income",
    key: factKey,
    value: trade,
    sourceNote: ctx.sourceNote,
  }));
  const factKeys = facts.map((fact) => fact.key);
  const decisions = [
    ...placed.map((sale) => boxDecision(ctx, sale, form)),
    scopeDecision(
      ctx,
      "decisions.scope.has_reportable_sales",
      `${form} from ${payerName} reports ${trades.length} sale(s).`,
      factKeys,
    ),
  ];
  if (opts.digitalAsset)
    decisions.push(
      scopeDecision(
        ctx,
        "decisions.scope.has_digital_assets",
        `1099-DA from ${payerName} reports ${trades.length} digital asset sale(s), so the 1040 digital asset question is Yes.`,
        factKeys,
      ),
    );
  /* In one transaction: a call that fails has changed no sale and no box, so it can be sent again as it is. */
  await recordFactsAndDecisions(ctx.scope, facts, decisions);
  return { tradeIds, factsWritten: facts.length, decisionsWritten: decisions.length, note };
}

export const ingestTrades = (...call: Parameters<typeof ingestInTurn>) =>
  inTurn(() => ingestInTurn(...call));
