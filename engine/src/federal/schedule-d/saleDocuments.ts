/*
 * Sales that a document other than Form 1099-B or 1099-DA reports.
 *
 * Form 1099-DIV boxes 9 and 10: "Amounts received by shareholders in corporate
 * liquidations. See Pub. 550" (irs-1040sd-inst-2025::sec::items-for-special::b03);
 * the distribution is "in full payment in exchange for the stock" (26 U.S.C.
 * 331(a)). Each one becomes a Form 8949 row per block of stock, box C or F (no
 * Form 1099-B), from the shareholder's answer (liquidationDistribution.ts).
 *
 * Form 1099-S: a sale of a main home or other real estate it reports goes on
 * Form 8949 (irs-1040sd-inst-2025::sec::sale-of-your-home::b01,
 * capital-assets-held-for::b02). The engine has no row for such a sale yet: a
 * Form 1099-S that no business property sale, installment sale or like-kind
 * exchange names is a gap on Schedule D.
 */

import {
  getForm1099SFacts,
  isDividendFactKey,
  liquidationDistributionAnswer,
  makeForm8949BoxDecisionKey,
  makeLiquidationDistributionFactKey,
  makeTradeFactKey,
  type DividendFactValue,
  type LiquidationDistributionFactValue,
  type TradeFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { termOfDates } from "../8949/term.js";

type FactRow = { key: string; value: unknown; category: string };

/* What Schedule D reads: the answers it waits for and the Forms 1099-S no sale reports. */
export interface SaleDocuments {
  /* The answers to ask, and the Forms 1099-DIV that wait for them. */
  waitingFor: string[];
  waitingForms: string[];
  unreportedForms1099S: string[];
}

/* The trade facts and box decisions that the liquidations add to the return's sales. */
export interface LiquidationSales {
  rows: FactRow[];
  boxes: Array<[string, string]>;
  waitingFor: string[];
  waitingForms: string[];
}

const accountSlugOf = (dividendKey: string): string => dividendKey.split(".")[1] ?? "";

function liquidations(facts: ReadonlyArray<FactRow>) {
  return facts
    .filter((row) => row.category === "investment_income" && isDividendFactKey(row.key))
    .map((row) => {
      const boxes = (row.value ?? {}) as DividendFactValue;
      return { key: row.key, boxes, distribution: sum(boxes.box9, boxes.box10) };
    })
    .filter(({ distribution }) => distribution > 0);
}

/*
 * One block's row. Pub. 550: "you must divide the distribution among the
 * blocks of stock you own in the following proportion: the number of shares in
 * that block over the total number of shares you own"; a gain once the block's
 * basis is recovered, and a loss "only after you have received the final
 * distribution" (irs-pub-550-2025::sec::liquidating-distributions::b01, b02).
 * Undefined: nothing to report this year.
 */
function blockRow(
  answer: LiquidationDistributionFactValue,
  block: LiquidationDistributionFactValue["blocks"][number],
  part: number,
): TradeFactValue | undefined {
  if (part <= block.basis && !answer.finalDistribution) return undefined;
  return {
    tradeId: "",
    description: "",
    quantity: block.shares,
    dateAcquired: block.dateAcquired,
    dateSold: answer.dateOfDistribution,
    proceeds: part,
    costBasis: block.basis,
  };
}

function rowsOf(
  key: string,
  payer: string,
  distribution: number,
  answer: LiquidationDistributionFactValue,
): LiquidationSales {
  const shares = sum(...answer.blocks.map((block) => block.shares));
  const out: LiquidationSales = { rows: [], boxes: [], waitingFor: [], waitingForms: [] };
  answer.blocks.forEach((block, index) => {
    const row = blockRow(answer, block, (distribution * block.shares) / shares);
    if (row === undefined) return;
    const tradeId = `liquidation-${accountSlugOf(key)}-${String(index + 1)}`;
    const trade = { ...row, tradeId, description: `${payer} (liquidating distribution)` };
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

/* Every liquidation's rows, and the Forms 1099-DIV whose answer is missing. */
export function liquidationSales(facts: ReadonlyArray<FactRow>): LiquidationSales {
  const out: LiquidationSales = { rows: [], boxes: [], waitingFor: [], waitingForms: [] };
  for (const { key, boxes, distribution } of liquidations(facts)) {
    const answer = liquidationDistributionAnswer(facts, key);
    if (answer === undefined) {
      out.waitingFor.push(makeLiquidationDistributionFactKey(key));
      out.waitingForms.push(key);
      continue;
    }
    const sales = rowsOf(key, boxes.payerName, distribution, answer);
    out.rows.push(...sales.rows);
    out.boxes.push(...sales.boxes);
  }
  return out;
}

/* A fact names a Form 1099-S by its form1099SKey field (businessPropertySale.ts and others). */
function namesForm(row: FactRow, formKey: string): boolean {
  const value = row.value as { form1099SKey?: unknown } | null;
  return typeof value === "object" && value?.form1099SKey === formKey;
}

export function saleDocuments(facts: ReadonlyArray<FactRow>): SaleDocuments {
  const forms = [...getForm1099SFacts(facts).keys()];
  const { waitingFor, waitingForms } = liquidationSales(facts);
  return {
    waitingFor,
    waitingForms,
    unreportedForms1099S: forms.filter((formKey) => !facts.some((row) => namesForm(row, formKey))),
  };
}

/*
 * Lines 7, 15 and 16 while a document's sale is not on Form 8949: a gap for a
 * Form 1099-S, blank while a liquidation answer is missing (it is asked).
 * Undefined when nothing holds them.
 */
export function saleDocumentHold(
  documents: SaleDocuments | undefined,
): { gap: string } | { waits: true } | undefined {
  const forms = documents?.unreportedForms1099S ?? [];
  if (forms.length > 0) {
    return {
      gap: `Form 1099-S ${forms.join(", ")}: no business property sale, installment sale or like-kind exchange names it (form1099SKey). A main home or other real estate it reports goes on Form 8949 (irs-1040sd-inst-2025::sec::sale-of-your-home::b01, capital-assets-held-for::b02), with the main home exclusion of Pub. 523; the engine has no Form 8949 row for such a sale yet.`,
    };
  }
  return (documents?.waitingFor.length ?? 0) > 0 ? { waits: true } : undefined;
}
