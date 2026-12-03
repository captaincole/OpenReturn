/*
 * Form 1099-DIV distributions that are Form 8949 sales, one row per block of
 * stock, box C or F (no Form 1099-B), from the shareholder's answer
 * (facts/kinds/liquidationDistribution.ts).
 *
 * Boxes 9 and 10: "Amounts received by shareholders in corporate liquidations.
 * See Pub. 550" (irs-1040sd-inst-2025::sec::items-for-special::b03); the
 * distribution is "in full payment in exchange for the stock" (26 U.S.C. 331(a)).
 *
 * Box 3: a nondividend distribution reduces the basis of the stock, and the
 * part above the basis "is taxable as a capital gain"; "Enter the name of the
 * payer of any taxable nondividend distributions in column (a) on Part I with
 * box C or box I checked or Part II with box F or box L checked ... Enter the
 * taxable part of the distribution in columns (d) and (h)"
 * (irs-8949-inst-2025::sec::part-ii::b13, b14; 26 U.S.C. 301(c)(2), (3)).
 */

import {
  isDividendFactKey,
  liquidationDistributionAnswer,
  makeForm8949BoxDecisionKey,
  makeLiquidationDistributionFactKey,
  makeNondividendDistributionFactKey,
  makeTradeFactKey,
  nondividendDistributionAnswer,
  type DividendFactValue,
  type LiquidatedStockBlock,
  type TradeFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { termOfDates } from "../8949/term.js";

type FactRow = { key: string; value: unknown; category: string };

/* The trade facts and box decisions that the documents add to the return's sales. */
export interface DocumentSales {
  rows: FactRow[];
  boxes: Array<[string, string]>;
  /* The answers to ask, and the documents that wait for them. */
  waitingFor: string[];
  waitingForms: string[];
}

export const noDocumentSales = (): DocumentSales => ({
  rows: [],
  boxes: [],
  waitingFor: [],
  waitingForms: [],
});

/* The answer both kinds share: the date and the blocks; `finalDistribution` is a liquidation's. */
interface BlocksAnswer {
  dateOfDistribution: string;
  finalDistribution?: boolean;
  blocks: LiquidatedStockBlock[];
}

/* One kind of distribution: the boxes that hold it, its answer, and one block's row. */
interface DistributionKind {
  idPrefix: string;
  amountOf: (boxes: DividendFactValue) => number;
  answerKeyOf: (dividendKey: string) => string;
  answerOf: (facts: ReadonlyArray<FactRow>, dividendKey: string) => BlocksAnswer | undefined;
  rowOf: (answer: BlocksAnswer, block: LiquidatedStockBlock, part: number, payer: string) => Row;
}

type Row = Omit<TradeFactValue, "tradeId"> | undefined;

const accountSlugOf = (dividendKey: string): string => dividendKey.split(".")[1] ?? "";

/*
 * Pub. 550: "you must divide the distribution among the blocks of stock you
 * own in the following proportion: the number of shares in that block over the
 * total number of shares you own"; a gain once the block's basis is recovered,
 * and a loss "only after you have received the final distribution"
 * (irs-pub-550-2025::sec::liquidating-distributions::b01, b02). Undefined:
 * nothing to report this year.
 */
const LIQUIDATION: DistributionKind = {
  idPrefix: "liquidation",
  amountOf: (boxes) => sum(boxes.box9, boxes.box10),
  answerKeyOf: makeLiquidationDistributionFactKey,
  answerOf: liquidationDistributionAnswer,
  rowOf: (answer, block, part, payer) => {
    if (part <= block.basis && answer.finalDistribution !== true) return undefined;
    return {
      description: `${payer} (liquidating distribution)`,
      quantity: block.shares,
      dateAcquired: block.dateAcquired,
      dateSold: answer.dateOfDistribution,
      proceeds: part,
      costBasis: block.basis,
    };
  },
};

/*
 * A block's taxable part: what its share of box 3 exceeds its basis by. Column
 * (a) is the payer's name and column (e) is blank (part-ii::b14). Undefined:
 * the basis covers the block's share, and nothing is reported.
 */
const NONDIVIDEND: DistributionKind = {
  idPrefix: "nondividend",
  amountOf: (boxes) => sum(boxes.box3),
  answerKeyOf: makeNondividendDistributionFactKey,
  answerOf: nondividendDistributionAnswer,
  rowOf: (answer, block, part, payer) => {
    const taxable = part - block.basis;
    if (taxable <= 0) return undefined;
    return {
      description: payer,
      noShareCount: true,
      dateAcquired: block.dateAcquired,
      dateSold: answer.dateOfDistribution,
      proceeds: taxable,
      basisColumnBlank: true,
    };
  },
};

function rowsOf(
  kind: DistributionKind,
  key: string,
  payer: string,
  distribution: number,
  answer: BlocksAnswer,
): DocumentSales {
  const shares = sum(...answer.blocks.map((block) => block.shares));
  const out = noDocumentSales();
  answer.blocks.forEach((block, index) => {
    const part = block.distribution ?? (distribution * block.shares) / shares;
    const row = kind.rowOf(answer, block, part, payer);
    if (row === undefined) return;
    const tradeId = `${kind.idPrefix}-${accountSlugOf(key)}-${String(index + 1)}`;
    const trade: TradeFactValue = { ...row, tradeId };
    const factKey = makeTradeFactKey(accountSlugOf(key), tradeId);
    out.rows.push({ key: factKey, value: trade, category: "investment_income" });
    const term = termOfDates(trade.dateAcquired, trade.dateSold);
    if (term !== undefined) {
      const box = term === "long" ? "partII.boxF" : "partI.boxC";
      out.boxes.push([makeForm8949BoxDecisionKey(tradeId), box]);
    }
  });
  return out;
}

function dividendForms(facts: ReadonlyArray<FactRow>) {
  return facts
    .filter((row) => row.category === "investment_income" && isDividendFactKey(row.key))
    .map((row) => ({ key: row.key, boxes: (row.value ?? {}) as DividendFactValue }));
}

function salesOfKind(facts: ReadonlyArray<FactRow>, kind: DistributionKind): DocumentSales {
  const out = noDocumentSales();
  for (const { key, boxes } of dividendForms(facts)) {
    const distribution = kind.amountOf(boxes);
    if (distribution <= 0) continue;
    const answer = kind.answerOf(facts, key);
    if (answer === undefined) {
      out.waitingFor.push(kind.answerKeyOf(key));
      out.waitingForms.push(key);
      continue;
    }
    const sales = rowsOf(kind, key, boxes.payerName, distribution, answer);
    out.rows.push(...sales.rows);
    out.boxes.push(...sales.boxes);
  }
  return out;
}

/* Several sources of rows as one. */
export function mergeDocumentSales(parts: readonly DocumentSales[]): DocumentSales {
  return {
    rows: parts.flatMap((part) => part.rows),
    boxes: parts.flatMap((part) => part.boxes),
    waitingFor: parts.flatMap((part) => part.waitingFor),
    waitingForms: [...new Set(parts.flatMap((part) => part.waitingForms))],
  };
}

/* Every liquidation's and nondividend distribution's rows, and the Forms 1099-DIV whose answer is missing. */
export function distributionSales(facts: ReadonlyArray<FactRow>): DocumentSales {
  return mergeDocumentSales([salesOfKind(facts, LIQUIDATION), salesOfKind(facts, NONDIVIDEND)]);
}
