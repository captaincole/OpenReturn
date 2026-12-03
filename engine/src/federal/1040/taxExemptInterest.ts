/*
 * Form 1040 line 2a from the documents: tax-exempt interest. Two texts add to
 * it. "Also include on line 2a any exempt-interest dividends from a mutual
 * fund or other regulated investment company. This amount should be shown in
 * box 12 of Form 1099-DIV" (irs-1040-inst-2025::sec::line-2a::b01), and "if you
 * acquired a tax-exempt bond at a premium, only report the net amount of
 * tax-exempt interest on line 2a (that is, the excess of the tax-exempt
 * interest received during the year over the amortized bond premium for the
 * year)" (same block): Form 1099-INT box 8 less box 13
 * (irs-1099int-inst-2025::sec::box-13-bond-premium-on-tax-exempt-bond::b01).
 * The offset needs no election (usc-26-2025::sec::s171::a-2 and ::c-1 limit the
 * election to taxable bonds), and premium above the interest "is a
 * nondeductible loss" (cfr-26-2025::sec::s1.171-2::a-4-ii), so each Form
 * 1099-INT nets to 0 at least. Schedule B's ABP Adjustment (boxes 11 and 12,
 * schedule-b/bondPremium.ts) is the taxable side of the same rule.
 *
 * Undefined with no Form 1099-INT and no Form 1099-DIV box 12 (the line stays
 * blank), or while a document waits for its exchange rate.
 */

import { isDividendFactKey, isInterestFactKey } from "../../facts/index.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../incomeInDollars.js";
import { atLeast, sum } from "../../money.js";
import { factsInCategory, type ResolverInputs } from "../../resolverInputs.js";

interface ExemptBoxes {
  box8?: number;
  box12?: number;
  box13?: number;
}

const documentsOf = (inputs: ResolverInputs, isKind: (key: string) => boolean) =>
  factsInCategory(inputs, "investment_income").filter((fact) => isKind(fact.key));

const notConverted = (value: unknown) =>
  waitsForExchangeRate(value) || exchangeRateGap(value) !== undefined;

/* A Form 1099-INT's box 8 less its box 13, never below 0. */
const netOfPremium = (boxes: ExemptBoxes) => atLeast(0, sum(boxes.box8) - sum(boxes.box13));

/* The exempt-interest dividends of each Form 1099-DIV that reports any. */
const exemptInterestDividends = (inputs: ResolverInputs) =>
  documentsOf(inputs, isDividendFactKey).filter(
    (fact) => sum((fact.value as ExemptBoxes | undefined)?.box12) > 0,
  );

export function documentTaxExemptInterest(inputs: ResolverInputs): number | undefined {
  const interest = documentsOf(inputs, isInterestFactKey);
  const dividends = exemptInterestDividends(inputs);
  if (interest.length === 0 && dividends.length === 0) return undefined;
  if ([...interest, ...dividends].some((fact) => notConverted(fact.value))) return undefined;
  const fromInterest = interest.map((fact) => netOfPremium((fact.value ?? {}) as ExemptBoxes));
  const fromDividends = dividends.map((fact) => sum((fact.value as ExemptBoxes).box12));
  return sum(...fromInterest, ...fromDividends);
}
