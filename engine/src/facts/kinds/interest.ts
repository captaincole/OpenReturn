import type { FactsView } from "../../types.js";
import type { TaxFactRow } from "../rows.js";
import type { AmountBox, IncomeInForeignCurrency } from "./foreignCurrency.js";

/* The 1099-INT as printed. */
export interface InterestBoxes {
  payerName: string;
  payerTin?: string;
  box1?: number; // Interest income
  box2?: number; // Early withdrawal penalty (an above-the-line deduction)
  box3?: number; // US savings bond and Treasury interest
  box4?: number; // Federal income tax withheld
  box5?: number; // Investment expenses
  box6?: number; // Foreign tax paid
  box7?: string; // Foreign country or US territory
  box8?: number; // Tax-exempt interest (flows to 1040 line 2a)
  box9?: number; // Specified private activity bond interest (AMT-relevant)
  box10?: number; // Market discount
  box11?: number; // Bond premium
  box12?: number; // Bond premium on Treasury obligations
  box13?: number; // Bond premium on tax-exempt bonds
  box15?: string; // State
  box16?: string; // State identification number
  box17?: number; // State income tax withheld
}

/*
 * A boolean: the taxpayer amortizes the premium on taxable bonds under section
 * 171, by a choice made this year or in an earlier year. "In the case of bonds
 * the interest on which is not excludible from gross income, this section
 * shall apply only if the taxpayer has so elected" (usc-26-2025::sec::s171::c-1);
 * the choice "is binding for the year you make it and for later tax years"
 * (irs-pub-550-2025::sec::choosing-to-amortize::b02). Asked when a Form
 * 1099-INT reports box 11 or box 12: the payer reports them "unless you were
 * notified in writing that the holder did not want to amortize bond premium"
 * (irs-1099int-inst-2025::sec::box-11-bond-premium::b01), which is not the
 * taxpayer's election.
 */
export const BOND_PREMIUM_ELECTION_KEY = "interest.amortize_bond_premium";

/* Amounts in U.S. dollars, or in the currency of `foreignCurrency` (foreignCurrency.ts). */
export interface InterestFactValue extends InterestBoxes {
  foreignCurrency?: IncomeInForeignCurrency<AmountBox<InterestBoxes>>;
}

export interface InterestFact {
  accountSlug: string;
  interest: InterestFactValue;
  sourceFact: TaxFactRow;
}

const INT_CATEGORY = "investment_income";
const INT_KEY_RE = /^account\.([^.]+)\.interest$/;

export function makeInterestFactKey(accountSlug: string): string {
  return `account.${accountSlug}.interest`;
}

/* Keeps 1099-INT box sums apart from 1099-DIV boxes with the same number. */
export function isInterestFactKey(key: string): boolean {
  return INT_KEY_RE.test(key);
}

export function isInterestFact(fact: TaxFactRow): boolean {
  return fact.category === INT_CATEGORY && INT_KEY_RE.test(fact.key);
}

export function parseInterestFact(fact: TaxFactRow): InterestFact | null {
  if (fact.category !== INT_CATEGORY) return null;
  const match = fact.key.match(INT_KEY_RE);
  if (!match) return null;
  const [, accountSlug] = match;
  return {
    accountSlug,
    interest: fact.value as InterestFactValue,
    sourceFact: fact,
  };
}

export function getInterestFacts(facts: FactsView): InterestFact[] {
  const out: InterestFact[] = [];
  for (const fact of facts.byCategory(INT_CATEGORY)) {
    const parsed = parseInterestFact(fact);
    if (parsed !== null) out.push(parsed);
  }
  return out;
}
