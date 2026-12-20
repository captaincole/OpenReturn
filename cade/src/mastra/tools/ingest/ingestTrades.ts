import {
  makeForm8949BoxDecisionKey,
  makeTradeFactKey,
  type Form8949Box,
  type TradeFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { recordDecision } from "../../db/aiDecisions";
import { recordIngestFact, slugify, type IngestCtx } from "./ingestShared";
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
});
export type TradeInput = z.infer<typeof TradeInputSchema>;

const tradeIdFor = (trade: TradeInput): string => {
  const ticker = trade.symbol ?? trade.cusip ?? slugify(trade.description);
  const slugDate = (date: string) => {
    const match = date.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
    if (!match) return slugify(date);
    const [, mm, dd, yy] = match;
    return `20${yy}-${mm}-${dd}`;
  };
  return `${slugify(ticker)}-${slugDate(trade.dateSold)}-q${trade.quantity ?? "none"}`;
};

/*
 * Two lots of the same security sold the same day in the same quantity share a
 * base id; the second and later ones take a -2, -3 suffix so each lot keeps its
 * own fact.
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

/* The box decision skips the grounding review: the broker classified the sale, not Cade. */
async function ingestOneTrade(
  ctx: IngestCtx,
  slug: string,
  input: TradeInput,
  digitalAsset: boolean,
  used: ReadonlySet<string>,
): Promise<string> {
  const tradeId = uniqueTradeId(tradeIdFor(input), used);
  const box = boxFor(input.term, input.basisReported, digitalAsset);
  const adjustment = adjustmentWithWashSale(input, box);
  if (adjustment === undefined) throw new Error(washSaleRefusal(input, box));
  const trade: TradeFactValue = {
    tradeId,
    description: input.description,
    cusip: input.cusip,
    symbol: input.symbol,
    quantity: input.quantity,
    dateAcquired: input.dateAcquired,
    dateSold: input.dateSold,
    proceeds: input.proceeds,
    costBasis: input.costBasis,
    adjustmentCode: adjustment.adjustmentCode,
    adjustmentAmount: adjustment.adjustmentAmount,
    federalIncomeTaxWithheld: input.federalIncomeTaxWithheld,
    ...(input.notStock === true && { noShareCount: true }),
    ...(input.contingentPaymentDebt === true && { contingentPaymentDebt: true }),
  };
  const factKey = makeTradeFactKey(slug, tradeId);
  await recordIngestFact(ctx, "investment_income", factKey, trade);

  const form = digitalAsset ? "1099-DA" : "1099-B";
  await recordDecision(ctx.scope, {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    filingId: ctx.filingId,
    taxYear: ctx.year,
    decisionKey: makeForm8949BoxDecisionKey(tradeId),
    decision: box,
    rationale:
      `${form} reports a ${termLabel(input.term)} ` +
      `${input.basisReported ? "covered" : "noncovered"} sale → Form 8949 ${box}.`,
    supportingFactKeys: [factKey],
    confidence: "high",
    sourceNote: `Auto-classified during ${form} ingest (broker-reported section)`,
  });
  return tradeId;
}

async function recordScopeDecision(
  ctx: IngestCtx,
  decisionKey: string,
  rationale: string,
  supportingFactKeys: string[],
): Promise<void> {
  await recordDecision(ctx.scope, {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    filingId: ctx.filingId,
    taxYear: ctx.year,
    decisionKey,
    decision: true,
    rationale,
    supportingFactKeys,
    confidence: "high",
    sourceNote: "Auto-recorded during 1099 ingest",
  });
}

export async function ingestTrades(
  ctx: IngestCtx,
  slug: string,
  trades: TradeInput[],
  payerName: string,
  opts: { digitalAsset: boolean },
): Promise<{ tradeIds: string[]; decisionsWritten: number }> {
  // Refuse before any write, so a retried call does not find half its sales recorded.
  const refusals = trades.flatMap((trade) => {
    const refusal = washSaleRefusal(
      trade,
      boxFor(trade.term, trade.basisReported, opts.digitalAsset),
    );
    return refusal === undefined ? [] : [refusal];
  });
  if (refusals.length > 0) throw new Error(refusals.join("\n"));
  const tradeIds: string[] = [];
  for (const trade of trades) {
    tradeIds.push(await ingestOneTrade(ctx, slug, trade, opts.digitalAsset, new Set(tradeIds)));
  }
  const factKeys = tradeIds.map((id) => makeTradeFactKey(slug, id));
  const form = opts.digitalAsset ? "1099-DA" : "1099-B";

  await recordScopeDecision(
    ctx,
    "decisions.scope.has_reportable_sales",
    `${form} from ${payerName} reports ${trades.length} sale(s).`,
    factKeys,
  );
  let decisionsWritten = tradeIds.length + 1;
  if (opts.digitalAsset) {
    await recordScopeDecision(
      ctx,
      "decisions.scope.has_digital_assets",
      `1099-DA from ${payerName} reports ${trades.length} digital asset sale(s), so the 1040 digital asset question is Yes.`,
      factKeys,
    );
    decisionsWritten++;
  }
  return { tradeIds, decisionsWritten };
}
