/*
 * Lines 2a, 2b, 3a and 3b from the 1099-INT and 1099-DIV facts (when Schedule B
 * does not give lines 2b and 3b). A foreign-currency fact that waits for its
 * exchange rate (incomeInDollars.ts) leaves its kind's slots undefined, so the
 * lines wait with it.
 */

import { isDividendFactKey, isInterestFactKey } from "../../facts/index.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../incomeInDollars.js";
import { sum } from "../../money.js";
import { factsInCategory, sumInvestmentBox, type ResolverInputs } from "../../resolverInputs.js";
import { bondCreditInterest } from "../8912/interest.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import { documentTaxExemptInterest } from "./taxExemptInterest.js";

type Slot<K extends keyof Form1040FilingInfo> = Form1040FilingInfo[K];

function factsOfKind(inputs: ResolverInputs, isKind: (key: string) => boolean) {
  return factsInCategory(inputs, "investment_income").filter((fact) => isKind(fact.key));
}

/* A fact not converted: it waits for a date, or it is a gap. */
const kindGap = (inputs: ResolverInputs, isKind: (key: string) => boolean): string | undefined =>
  factsOfKind(inputs, isKind)
    .map((fact) => exchangeRateGap(fact.value))
    .find((gap): gap is string => gap !== undefined);

const kindWaitsForRate = (inputs: ResolverInputs, isKind: (key: string) => boolean): boolean =>
  factsOfKind(inputs, isKind).some((fact) => waitsForExchangeRate(fact.value));

const kindWaits = (inputs: ResolverInputs, isKind: (key: string) => boolean) =>
  kindWaitsForRate(inputs, isKind) || kindGap(inputs, isKind) !== undefined;

/*
 * The filter pins each box to 1099-INT: other 1099 sections may reuse low
 * box names. No interest facts: undefined, so the cells stay blank, not "0".
 */
function documentInterestSlots(inputs: ResolverInputs): Form1040FilingInfo {
  const taxExemptInterestTotal = documentTaxExemptInterest(
    inputs,
  ) as Slot<"taxExemptInterestTotal">;
  const taxableInterestGap = kindGap(inputs, isInterestFactKey);
  const taxableInterestWaits = kindWaitsForRate(inputs, isInterestFactKey) ? true : undefined;
  if (factsOfKind(inputs, isInterestFactKey).length === 0 || kindWaits(inputs, isInterestFactKey)) {
    return {
      taxableInterestTotal: undefined,
      taxExemptInterestTotal,
      taxableInterestGap,
      taxableInterestWaits,
    };
  }
  const box = (name: string) => sumInvestmentBox(inputs, name, isInterestFactKey);
  return {
    /*
     * Box 3 (US savings bond and Treasury interest) is taxable federally, and
     * box 10 (accrued market discount) is taxable interest, as on Schedule B
     * line 1 (irs-1040sb-inst-2025::sec::line-1::b01). Bond premium (boxes 11
     * and 12) comes off only on Schedule B, which then files (bondPremium.ts).
     */
    taxableInterestTotal: (box("box1") +
      box("box3") +
      box("box10")) as Slot<"taxableInterestTotal">,
    // Line 2a: box 8 less box 13, and Form 1099-DIV box 12 (taxExemptInterest.ts).
    taxExemptInterestTotal,
    taxableInterestGap,
    taxableInterestWaits,
  };
}

/*
 * MANUAL EDIT: a held tax credit bond's credit that no Form 1099-INT reports
 * is taxable interest too (federal/8912/interest.ts), also when Schedule B does
 * not file. It waits while a bond does; no bond, the 1099-INT totals as before.
 */
export function interestSlots(inputs: ResolverInputs): Form1040FilingInfo {
  const slots = documentInterestSlots(inputs);
  const bondInterest = bondCreditInterest(inputs).map((row) => row.amount);
  if (bondInterest.length === 0 || kindWaits(inputs, isInterestFactKey)) return slots;
  const waits = bondInterest.some((amount) => amount === undefined);
  return {
    ...slots,
    taxableInterestTotal: waits
      ? undefined
      : (sum(slots.taxableInterestTotal, ...bondInterest) as Slot<"taxableInterestTotal">),
    taxableInterestWaits: waits ? true : slots.taxableInterestWaits,
  };
}

/* Boxes 1b and 1a of every investment fact, as before; undefined while a 1099-DIV fact waits. */
export function dividendSlots(inputs: ResolverInputs): Form1040FilingInfo {
  const ordinaryDividendsGap = kindGap(inputs, isDividendFactKey);
  const ordinaryDividendsWaits = kindWaitsForRate(inputs, isDividendFactKey) ? true : undefined;
  if (kindWaits(inputs, isDividendFactKey)) {
    return {
      qualifiedDividends: undefined,
      ordinaryDividends: undefined,
      ordinaryDividendsGap,
      ordinaryDividendsWaits,
    };
  }
  return {
    qualifiedDividends: sumInvestmentBox(inputs, "box1b") as Slot<"qualifiedDividends">,
    ordinaryDividends: sumInvestmentBox(inputs, "box1a") as Slot<"ordinaryDividends">,
    ordinaryDividendsGap,
    ordinaryDividendsWaits,
  };
}
