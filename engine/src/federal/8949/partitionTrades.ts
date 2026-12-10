import {
  isLongTermBox,
  makeForm8949BoxDecisionKey,
  printsShareCount,
  printsUnitCount,
  type Form8949Box,
  type TradeFactValue,
} from "../../facts/index.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../incomeInDollars.js";
import { isDigitalAssetBox } from "./boxes.js";
import type { BoxedTrade } from "./copyPlan.js";
import { netProceedsOfUnreportedSale, rowAdjustment } from "./lines.js";
import { termOfDates } from "./term.js";

/*
 * Mirrors facts/kinds/trade.ts. parseTradeFact() needs a full TaxFactRow,
 * and the resolver only sees {key, value, category}.
 */
const TRADE_KEY_RE = /^account\.([^.]+)\.trades\.([^.]+)$/;

export interface PartitionedTrades {
  short: TradeFactValue[];
  long: TradeFactValue[];
  boxed: BoxedTrade[];
  factKeys: string[];
  /* The stated-quantity key of each trade whose share count is unknown. */
  missingQuantityKeys: string[];
  /* The box decision of each trade whose term neither a decision nor the dates settle. */
  missingTermKeys: string[];
  /* The reported-basis key of each trade with no basis in box 1e and none stated. */
  missingBasisKeys: string[];
}

type FactRow = { key: string; value: unknown; category: string };

/* Reported basis and stated share counts: numeric facts keyed next to their trade. */
function statedNumbers(facts: ReadonlyArray<FactRow>): Map<string, number> {
  const stated = new Map<string, number>();
  for (const row of facts) {
    if (row.category === "capital_gains" && typeof row.value === "number") {
      stated.set(row.key, row.value);
    }
  }
  return stated;
}

/*
 * The box of a sale: the per-trade box decision wins over the dates, since
 * the broker reports the term (Form 1099-B box 2). With no decision the dates
 * set the Part (term.ts). When neither settles the term (a "VARIOUS" or blank
 * acquisition date), the engine asks for the box and the sale waits in Part I:
 * the instructions send a broker's unknown term to "your own records"
 * (irs-8949-inst-2025::sec::short-term-or-long-term::b02).
 *
 * With no decision, the statement's basis sets the box. Box A or D takes a sale
 * "with an amount shown for cost or other basis"; box B or E a sale "without an
 * amount shown for cost or other basis" (irs-8949-inst-2025::sec::part-i::b02,
 * b03; part-ii::b02, b03 the same for long-term). A blank box 1e is box B or E.
 */
function boxOf(
  trade: TradeFactValue,
  decided: unknown,
): { box: Form8949Box; longTerm: boolean; termKnown: boolean } {
  if (typeof decided === "string") {
    return { box: decided as Form8949Box, longTerm: isLongTermBox(decided), termKnown: true };
  }
  const term = termOfDates(trade.dateAcquired, trade.dateSold);
  const longTerm = term === "long";
  const basisShown = trade.costBasis !== undefined;
  const box: Form8949Box = longTerm
    ? basisShown
      ? "partII.boxD"
      : "partII.boxE"
    : basisShown
      ? "partI.boxA"
      : "partI.boxB";
  return { box, longTerm, termKnown: term !== undefined };
}

/*
 * Whether column (a) needs a count the description lacks: "For stock, include
 * the number of shares", and "For a digital asset, include ... the exact units
 * sold" (irs-8949-inst-2025::sec::part-ii::b15). Property that is not stock
 * (a bond, real estate) prints its description alone.
 */
function needsCount(trade: TradeFactValue, box: Form8949Box): boolean {
  if (isDigitalAssetBox(box)) return !printsUnitCount(trade.description);
  if (trade.noShareCount === true) return false;
  return !printsShareCount(trade.description);
}

/*
 * DECISION (2026-11-29, by the author, 8949-1): every sale is a Form 8949 row,
 * a box A or D sale with no adjustment too. Exception 1 says "You may
 * aggregate those transactions and report them directly on either line 1a ...
 * or line 8a ... of Schedule D" (irs-8949-inst-2025::sec::part-ii::b04, b05);
 * line 1 says "Enter all sales and exchanges of capital assets" on the form
 * (line-1::b01). The engine applies one rule to every return: the rows.
 */
export function partitionTrades(
  facts: ReadonlyArray<FactRow>,
  decisionByKey: Map<string, unknown>,
): PartitionedTrades {
  const out: PartitionedTrades = {
    short: [],
    long: [],
    boxed: [],
    factKeys: [],
    missingQuantityKeys: [],
    missingTermKeys: [],
    missingBasisKeys: [],
  };
  const stated = statedNumbers(facts);
  for (const row of facts) {
    if (row.category !== "investment_income") continue;
    if (!TRADE_KEY_RE.test(row.key)) continue;
    addTrade(out, row.key, row.value as TradeFactValue, stated, decisionByKey);
  }
  return out;
}

/*
 * One sale. Column (e) needs its basis: box 1e, else the basis the taxpayer
 * states. "For noncovered securities, enter the correct basis of the property
 * in column (e) if: No basis is shown on Form 1099-B or Form 1099-DA"
 * (irs-8949-inst-2025::sec::part-ii::b27). With neither, the engine asks for
 * it and the sale waits; it never takes the basis as $0.
 */
function addTrade(
  out: PartitionedTrades,
  key: string,
  printed: TradeFactValue,
  stated: Map<string, number>,
  decisionByKey: Map<string, unknown>,
): void {
  const quantity = printed.quantity ?? stated.get(`${key}.quantity`);
  const statedTrade: TradeFactValue = { ...printed, quantity };
  const boxKey = makeForm8949BoxDecisionKey(statedTrade.tradeId);
  const { box, longTerm, termKnown } = boxOf(statedTrade, decisionByKey.get(boxKey));
  if (quantity === undefined && needsCount(printed, box)) {
    out.missingQuantityKeys.push(`${key}.quantity`);
  }
  if (!termKnown) out.missingTermKeys.push(boxKey);
  const trade = netProceedsOfUnreportedSale(statedTrade, box);
  (longTerm ? out.long : out.short).push(trade);
  const blankColumn = trade.basisColumnBlank === true ? 0 : undefined;
  const basis = trade.costBasis ?? stated.get(`${key}.reported_basis`) ?? blankColumn;
  // A sale in a foreign currency not converted has no amounts (incomeInDollars.ts).
  const rateGap = exchangeRateGap(printed);
  const waitsForRate = waitsForExchangeRate(printed);
  const basisMissing = basis === undefined && !waitsForRate && rateGap === undefined;
  if (basisMissing) out.missingBasisKeys.push(`${key}.reported_basis`);
  const adjustment =
    trade.adjustmentGap === undefined
      ? rowAdjustment(trade.adjustmentCode, trade.adjustmentAmount, box, {
          contingentPaymentDebt: trade.contingentPaymentDebt,
        })
      : { codeGap: trade.adjustmentGap, amountGap: trade.adjustmentGap };
  out.boxed.push({
    trade,
    box,
    basis,
    ...(waitsForRate && { waitsForRate: true }),
    ...((!termKnown || basisMissing) && { waitsForAnswer: true }),
    ...(rateGap !== undefined && { rateGap }),
    ...(Object.keys(adjustment).length > 0 && { adjustment }),
  });
  out.factKeys.push(key);
}
