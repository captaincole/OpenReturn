/*
 * The ABP Adjustment on Schedule B line 1, from Form 1099-INT box 11 (bond
 * premium) and box 12 (bond premium on Treasury obligations). The payer
 * reports the gross interest in box 1 or box 3 when it fills box 11 or 12
 * (irs-1099int-inst-2025::sec::box-11-bond-premium::b01,
 * ::box-12-bond-premium-on-treasury-obligations::b01). A taxpayer who amortizes
 * the premium under section 171 offsets the interest with it
 * (usc-26-2025::sec::s171::e): "Under your last entry on line 1, put a subtotal
 * of all interest listed on line 1. Below this subtotal, enter the amortizable
 * bond premium ... and label this amount “ABP Adjustment.” Subtract this amount
 * from the subtotal, and enter the result on line 2"
 * (irs-pub-550-2025::sec::how-to-report-amortization-taxable::b01;
 * irs-1040sb-inst-2025::sec::line-1::b04). On a taxable bond the offset applies
 * only with the taxpayer's election (usc-26-2025::sec::s171::c-1), so the
 * engine asks for it. Box 13 (tax-exempt bonds) reduces Form 1040 line 2a, not
 * Schedule B.
 */

import { BOND_PREMIUM_ELECTION_KEY, isInterestFactKey } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { factsInCategory, type ResolverInputs } from "../../resolverInputs.js";
import type { PayerAmount } from "./filingInfo.js";

export const ABP_ADJUSTMENT = "ABP Adjustment";

export const PREMIUM_OVER_INTEREST_GAP =
  "A Form 1099-INT reports more bond premium (box 11 or 12) than interest (box 1 or 3): the excess is a deduction on Schedule A line 16, limited by the bond's interest and premium of earlier accrual periods (irs-pub-550-2025::sec::how-to-report-amortization-taxable::b01), which the engine does not have.";

interface PremiumBoxes {
  box1?: number;
  box3?: number;
  box11?: number;
  box12?: number;
}

const premiumOf = (boxes: PremiumBoxes) => sum(boxes.box11, boxes.box12);

/* Box 11 offsets the interest of box 1, box 12 that of box 3. */
const premiumOverInterest = (boxes: PremiumBoxes) =>
  sum(boxes.box11) > sum(boxes.box1) || sum(boxes.box12) > sum(boxes.box3);

export interface BondPremium {
  /* The ABP Adjustment row: a negative amount, undefined while the election waits, or a gap. */
  rows: PayerAmount[];
  missingInputs: string[];
  factKeys: string[];
}

export function bondPremium(inputs: ResolverInputs): BondPremium {
  const facts = factsInCategory(inputs, "investment_income").filter(
    (row) => isInterestFactKey(row.key) && premiumOf(row.value as PremiumBoxes) > 0,
  );
  const factKeys = facts.map((row) => row.key);
  if (facts.length === 0) return { rows: [], missingInputs: [], factKeys };
  const election = inputs.factByKey.get(BOND_PREMIUM_ELECTION_KEY);
  const row = (fields: Partial<PayerAmount>): PayerAmount => ({
    payerName: ABP_ADJUSTMENT,
    amount: undefined,
    subtracted: true,
    ...fields,
  });
  if (typeof election !== "boolean") {
    return { rows: [row({})], missingInputs: [BOND_PREMIUM_ELECTION_KEY], factKeys };
  }
  if (!election) return { rows: [], missingInputs: [], factKeys };
  const boxes = facts.map((fact) => fact.value as PremiumBoxes);
  if (boxes.some(premiumOverInterest)) {
    return { rows: [row({ gap: PREMIUM_OVER_INTEREST_GAP })], missingInputs: [], factKeys };
  }
  const premium = roundDollars(sum(...boxes.map(premiumOf)));
  return { rows: [row({ amount: -premium })], missingInputs: [], factKeys };
}
