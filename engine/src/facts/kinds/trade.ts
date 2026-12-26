/*
 * One fact per 1099-B or 1099-DA sale. The key convention lives only here.
 * The Form 8949 box is the AI decision `decisions.trade.{tradeId}.form_8949_box`, not a field.
 * A taxpayer-given basis (box 1e blank) is a separate "capital_gains" fact so its citation is the taxpayer.
 */

import type { FactsView } from "../../types.js";
import type { TaxFactRow } from "../rows.js";
import type { SaleInForeignCurrency } from "./foreignCurrency.js";

export interface TradeFactValue {
  tradeId: string;
  description: string;
  cusip?: string;
  symbol?: string;
  /* Blank when the broker prints none (box 1a holds only a description). */
  quantity?: number;
  /* "MM/DD/YY" as printed, or "VARIOUS". Noncovered sales can leave it blank. */
  dateAcquired?: string;
  dateSold: string;
  proceeds: number;
  /* Box 1e. Read it with basisOf(), which falls back to the taxpayer-reported basis. */
  costBasis?: number;
  adjustmentCode?: string; // Form 8949 column (f)
  adjustmentAmount?: number; // column (g)
  /*
   * Form 1099-B box 4 (Form 1099-DA box 4): backup withholding on this sale
   * (irs-1099b-inst-2025::sec::box-4-federal-income-tax-withheld::b01). Form
   * 1040 line 25b adds it. Absent: none withheld.
   */
  federalIncomeTaxWithheld?: number;
  /* Proceeds and costBasis in a foreign currency (foreignCurrency.ts); absent: U.S. dollars. */
  foreignCurrency?: SaleInForeignCurrency;
  /*
   * True when Form 8949 column (a) prints the description with no share count,
   * and the engine asks for none: property that is not stock (a bond, an
   * option, real estate), or a row the instructions name by its document or
   * payer. "For stock, include the number of shares"
   * (irs-8949-inst-2025::sec::part-ii::b15). Absent: stock or a fund share.
   */
  noShareCount?: boolean;
  /*
   * True for a row whose column (e) the instructions leave blank: the gain of a
   * charitable gift annuity (Form 1099-R box 3) and a taxable nondividend
   * distribution go in columns (d) and (h) only
   * (irs-8949-inst-2025::sec::part-ii::b10, b14). Column (e) is 0 in the arithmetic.
   */
  basisColumnBlank?: boolean;
  /*
   * True when Form 1099-B box 2 (or Form 1099-DA box 6) "Ordinary" is checked
   * for a taxable contingent payment debt instrument subject to the
   * noncontingent bond method (irs-8949-inst-2025::sec::part-ii::b12, b38):
   * its code O column (g) adjustment also moves to interest income or an
   * ordinary loss. Absent or false: code O is a general "other adjustment"
   * (sec::part-ii::b40).
   */
  contingentPaymentDebt?: boolean;
  /*
   * Set only on a row the engine builds from another sale fact (a main home:
   * federal/schedule-d/homeExclusion.ts): why it cannot figure columns (f) and
   * (g). Those columns, column (h) and the box's totals are then the gap.
   */
  adjustmentGap?: string;
}

export interface TradeFact {
  accountSlug: string;
  tradeId: string;
  trade: TradeFactValue;
  sourceFact: TaxFactRow;
  reportedBasis?: { costBasis: number; sourceFact: TaxFactRow };
}

export function basisOf(trade: TradeFact): number | undefined {
  return trade.trade.costBasis ?? trade.reportedBasis?.costBasis;
}

export function isVariousDate(date: string): boolean {
  return date.trim().toUpperCase() === "VARIOUS";
}

const TRADE_CATEGORY = "investment_income";
/*
 * A trade id ends in the quantity, so it can hold a decimal point
 * ("acme-2025-03-04-q10.5"); an account slug can hold dots ("j.p.morgan"). A
 * dot before a letter ends the key: a number stated beside the sale starts
 * there (".reported_basis").
 */
const TRADE_KEY_RE = /^account\.(.+)\.trades\.([^.]+(?:\.\d[^.]*)?)$/;

/* Part I is short-term, Part II long-term. Boxes G–L are the 2025 1099-DA boxes. */
export const FORM_8949_BOXES = [
  "partI.boxA",
  "partI.boxB",
  "partI.boxC",
  "partI.boxG",
  "partI.boxH",
  "partI.boxI",
  "partII.boxD",
  "partII.boxE",
  "partII.boxF",
  "partII.boxJ",
  "partII.boxK",
  "partII.boxL",
] as const;
export type Form8949Box = (typeof FORM_8949_BOXES)[number];

/* A decision's value is whatever was recorded: a sale in no box of the form would be on no line. */
export function isForm8949Box(value: unknown): value is Form8949Box {
  return FORM_8949_BOXES.some((box) => box === value);
}

export function makeForm8949BoxDecisionKey(tradeId: string): string {
  return `decisions.trade.${tradeId}.form_8949_box`;
}

export function isForm8949BoxDecisionKey(key: string): boolean {
  return key.startsWith("decisions.trade.") && key.endsWith(".form_8949_box");
}

export function isLongTermBox(box: string): boolean {
  return box.startsWith("partII.");
}

const REPORTED_BASIS_CATEGORY = "capital_gains";

export function makeReportedBasisFactKey(accountSlug: string, tradeId: string): string {
  return `${makeTradeFactKey(accountSlug, tradeId)}.reported_basis`;
}

export function isReportedBasisFact(fact: TaxFactRow): boolean {
  return fact.category === REPORTED_BASIS_CATEGORY && fact.key.endsWith(".reported_basis");
}

/*
 * Schedule D (540) column (c): the California basis of one sale, where it differs
 * from the federal basis (ca-540-sched-d-inst-2025::sec::line-1::b02). A number in
 * dollars, category capital_gains, keyed next to its trade; absent means the
 * California basis is the federal basis.
 */
const CALIFORNIA_BASIS_SUFFIX = ".california_basis";

export function californiaBasisKeyOf(tradeFactKey: string): string {
  return `${tradeFactKey}${CALIFORNIA_BASIS_SUFFIX}`;
}

export function makeCaliforniaBasisFactKey(accountSlug: string, tradeId: string): string {
  return californiaBasisKeyOf(makeTradeFactKey(accountSlug, tradeId));
}

/* Form 8949 column (a) wants the number of shares. When box 1a prints none, the taxpayer states it. */
export function makeStatedQuantityFactKey(accountSlug: string, tradeId: string): string {
  return `${makeTradeFactKey(accountSlug, tradeId)}.quantity`;
}

export function isStatedQuantityFact(fact: TaxFactRow): boolean {
  return fact.category === REPORTED_BASIS_CATEGORY && fact.key.endsWith(".quantity");
}

/* Box 1a sometimes carries the count already: "91.207 sh SAMPLE INC", "100 shares XYZ". */
export function printsShareCount(description: string): boolean {
  return /^\d[\d,.]*\s*(sh|shs|shares)\b/i.test(description);
}

const isCountCharacter = (char: string): boolean =>
  (char >= "0" && char <= "9") || char === "," || char === ".";

/*
 * A digital asset's description that starts with its units: "0.5 BTC",
 * "1,200 USDC". The first word is a number with at least one digit.
 */
export function printsUnitCount(description: string): boolean {
  const first = description.trim().split(" ")[0] ?? "";
  return (
    [...first].every(isCountCharacter) && [...first].some((char) => char >= "0" && char <= "9")
  );
}

export function makeTradeFactKey(accountSlug: string, tradeId: string): string {
  return `account.${accountSlug}.trades.${tradeId}`;
}

export function isTradeFact(fact: TaxFactRow): boolean {
  return fact.category === TRADE_CATEGORY && TRADE_KEY_RE.test(fact.key);
}

/*
 * Earlier versions read no sale whose account has a dot ("j.p.morgan"). A
 * statement sent again as "j-p-morgan" is then saved twice, and only the second
 * was on the return: the first still does not count.
 */
export function isResavedTradeKey(key: string, keys: { has(key: string): boolean }): boolean {
  const [, accountSlug, tradeId] = TRADE_KEY_RE.exec(key) ?? [];
  if (!accountSlug?.includes(".")) return false;
  const words = accountSlug.toLowerCase().split(/[^a-z0-9]+/);
  return keys.has(makeTradeFactKey(words.filter(Boolean).join("-"), tradeId));
}

/* Trusts the value shape: ingest writes it through typed helpers. */
export function parseTradeFact(fact: TaxFactRow): TradeFact | null {
  if (fact.category !== TRADE_CATEGORY) return null;
  const match = fact.key.match(TRADE_KEY_RE);
  if (!match) return null;
  const [, accountSlug, tradeId] = match;
  return {
    accountSlug,
    tradeId,
    trade: fact.value as TradeFactValue,
    sourceFact: fact,
  };
}

export function getTradeFacts(facts: FactsView): TradeFact[] {
  const out: TradeFact[] = [];
  for (const fact of facts.byCategory(TRADE_CATEGORY)) {
    const parsed = parseTradeFact(fact);
    if (parsed === null) continue;
    const basisRow = facts.get(makeReportedBasisFactKey(parsed.accountSlug, parsed.tradeId));
    if (basisRow !== undefined && typeof basisRow.value === "number") {
      parsed.reportedBasis = { costBasis: basisRow.value, sourceFact: basisRow };
    }
    out.push(parsed);
  }
  return out;
}
