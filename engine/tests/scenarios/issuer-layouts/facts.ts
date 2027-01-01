/*
 * Ground-truth facts for the five issuer-layout PDFs (from #1205) used by the document-ingest eval.
 * Not registered as a tax-return scenario in engine/tests/scenarios/index.ts.
 */
import {
  MORTGAGE_KEYS,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type InterestFactValue,
  type RetirementDistributionFactValue,
  type TaxFactRow,
  type W2FactValue,
} from "../../../src/facts/index.js";
import { DISTRIBUTIONS, INTEREST, MORTGAGE } from "../../unit/documents/householdValues.js";
import { W2 } from "../../unit/documents/w2Values.js";

const TAX_YEAR = 2025;
const SOURCE = "issuer-layout eval document";

const fact = (category: string, key: string, value: TaxFactRow["value"]): TaxFactRow => ({
  id: key,
  userId: "issuer-layouts",
  taxYear: TAX_YEAR,
  category,
  key,
  value,
  sourceNote: SOURCE,
  createdAt: "2026-01-01T00:00:00Z",
});

/* The four-copy W-2 sheet prints a masked SSN on every copy. */
const W2_FOUR_UP: W2FactValue = {
  ...W2,
  employee: W2.employee ? { ...W2.employee, ssn: "XXX-XX-8801" } : undefined,
};

const BANK_INTEREST: InterestFactValue = {
  payerName: INTEREST.payerName,
  payerTin: INTEREST.payerTin,
  box1: INTEREST.box1,
  box2: INTEREST.box2,
};

const custodianDistributions: RetirementDistributionFactValue[] = [
  DISTRIBUTIONS,
  ...(DISTRIBUTIONS.more ?? []),
].map((dist) => {
  const { more: _more, box14, ...rest } = dist as typeof DISTRIBUTIONS;
  return {
    ...rest,
    ...(box14 ? { box14 } : {}),
    payerName: DISTRIBUTIONS.payerName,
    payerTin: DISTRIBUTIONS.payerTin,
  };
});

export const ISSUER_LAYOUTS_TAX_YEAR = TAX_YEAR;

export const issuerLayoutsFacts: TaxFactRow[] = [
  fact("wages", makeW2FactKey("larkmoor-four-up"), W2_FOUR_UP),
  fact("wages", makeW2FactKey("larkmoor-stacked"), W2),
  fact("investment_income", makeInterestFactKey("first-prairie-bank"), BANK_INTEREST),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("oakhaven-trust-company", "code-7"),
    custodianDistributions[0],
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("oakhaven-trust-company", "code-g"),
    custodianDistributions[1],
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("oakhaven-trust-company", "code-t"),
    custodianDistributions[2],
  ),
  fact("mortgage", MORTGAGE_KEYS.interestForm1098, MORTGAGE.box1),
  fact("mortgage", MORTGAGE_KEYS.outstandingPrincipalForm1098, MORTGAGE.box2),
  fact("mortgage", MORTGAGE_KEYS.originationDateForm1098, MORTGAGE.box3),
];
