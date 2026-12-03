/* One fact per account: 1099-DIV box totals. Schedule B lists one row per fact. */

import type { FactsView } from "../../types.js";
import type { TaxFactRow } from "../rows.js";
import type { AmountBox, IncomeInForeignCurrency } from "./foreignCurrency.js";

/* The 1099-DIV as printed. */
export interface DividendBoxes {
  payerName: string;
  payerTin?: string;
  box1a?: number; // Total ordinary dividends
  box1b?: number; // Qualified dividends
  box2a?: number; // Total capital gain distributions
  box2b?: number; // Unrecap. Sec. 1250 gain
  box2d?: number; // Collectibles (28%) gain
  box3?: number; // Non-dividend distributions
  box4?: number; // Federal income tax withheld
  box5?: number; // Section 199A dividends
  box6?: number; // Investment expenses
  box7?: number; // Foreign tax paid
  box9?: number; // Cash liquidation distributions
  box10?: number; // Non-cash liquidation distributions
  box12?: number; // Exempt-interest dividends
  box13?: number; // Specified private activity bond interest dividends
  box14?: string; // State (Form 540 line 71, Schedule A line 5a)
  box15?: string; // State identification no.
  box16?: number; // State tax withheld
}

/* Amounts in U.S. dollars, or in the currency of `foreignCurrency` (foreignCurrency.ts). */
export interface DividendFactValue extends DividendBoxes {
  foreignCurrency?: IncomeInForeignCurrency<AmountBox<DividendBoxes>>;
}

export interface DividendFact {
  accountSlug: string;
  dividends: DividendFactValue;
  sourceFact: TaxFactRow;
}

const DIV_CATEGORY = "investment_income";
const DIV_KEY_RE = /^account\.([^.]+)\.dividends$/;

export function makeDividendFactKey(accountSlug: string): string {
  return `account.${accountSlug}.dividends`;
}

export function isDividendFactKey(key: string): boolean {
  return DIV_KEY_RE.test(key);
}

export function isDividendFact(fact: TaxFactRow): boolean {
  return fact.category === DIV_CATEGORY && DIV_KEY_RE.test(fact.key);
}

export function parseDividendFact(fact: TaxFactRow): DividendFact | null {
  if (fact.category !== DIV_CATEGORY) return null;
  const match = fact.key.match(DIV_KEY_RE);
  if (!match) return null;
  const [, accountSlug] = match;
  return {
    accountSlug,
    dividends: fact.value as DividendFactValue,
    sourceFact: fact,
  };
}

export function getDividendFacts(facts: FactsView): DividendFact[] {
  const out: DividendFact[] = [];
  for (const fact of facts.byCategory(DIV_CATEGORY)) {
    const parsed = parseDividendFact(fact);
    if (parsed !== null) out.push(parsed);
  }
  return out;
}
