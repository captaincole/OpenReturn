/*
 * Form 8960 Who Must File while a sale's basis is missing: Form 8949 asks for
 * the basis and the sale waits; it never takes the basis as $0
 * (federal/8949/partitionTrades.ts). The MAGI test waits the same way while
 * the answer decides it (irs-8960-inst-2025::sec::who-must-file::b01).
 */

import { describe, expect, it } from "vitest";
import {
  makeInterestFactKey,
  makeReportedBasisFactKey,
  makeTradeFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import { resolve8960Info } from "../../../../src/federal/8960/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const wages = (box1: number): Fact => ({
  key: makeW2FactKey("acme"),
  category: "wages",
  value: { employerName: "Acme", employerEin: "00-0000001", box1, box2: 0 },
});
const interest: Fact = {
  key: makeInterestFactKey("bank"),
  category: "investment_income",
  value: { payerName: "Bank", box1: 500 },
};
/* A noncovered sale: box 1e printed no basis. */
const sale: Fact = {
  key: makeTradeFactKey("etrade", "etr-01"),
  category: "investment_income",
  value: {
    tradeId: "etr-01",
    description: "100 sh SAMPLE INC",
    dateAcquired: "12/01/2015",
    dateSold: "11/27/2025",
    proceeds: 60000,
  },
};
const basis = (amount: number): Fact => ({
  key: makeReportedBasisFactKey("etrade", "etr-01"),
  category: "capital_gains",
  value: amount,
});

const files8960 = (facts: Fact[]) =>
  resolve8960Info(
    makeResolverInputs({
      facts,
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    }),
  ).mustFile?.["form-8960"]?.value;

describe("Form 8960 who files while a sale's basis is missing (note b)", () => {
  it("waits when the basis decides whether MAGI is over the threshold", () => {
    // $180,500 without the sale; up to $240,500 with a basis of $0.
    expect(files8960([wages(180000), interest, sale])).toBeUndefined();
  });

  it("files or not once the basis is stated", () => {
    expect(files8960([wages(180000), interest, sale, basis(55000)])).toBe(false);
    expect(files8960([wages(180000), interest, sale, basis(10000)])).toBe(true);
  });

  it("decides without the basis when the rest of MAGI settles it", () => {
    expect(files8960([wages(250000), interest, sale])).toBe(true);
    expect(
      files8960([
        wages(100000),
        interest,
        { ...sale, value: { ...(sale.value as object), proceeds: 5000 } },
      ]),
    ).toBe(false);
  });
});
