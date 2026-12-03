/*
 * Form 8960's MAGI upper bound and a statutory employee's Form W-2 (note d).
 * Its box 1 is not wages on Form 1040 line 1a: it is line 1 of its own
 * Schedule C (irs-1040-inst-2025::sec::were-you-a-statutory::b01), which the
 * bound already counts as a business. So it counts once.
 */

import { describe, expect, it } from "vitest";
import { makeInterestFactKey, makeW2FactKey } from "../../../../src/facts/index.js";
import { magiUpperBound } from "../../../../src/federal/8960/mustFile.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const w2 = (slug: string, box1: number, statutoryEmployee = false): Fact => ({
  key: makeW2FactKey(slug),
  category: "wages",
  value: {
    employerName: slug,
    employerEin: "00-0000001",
    box1,
    box2: 0,
    ...(statutoryEmployee && { box13: { statutoryEmployee: true } }),
  },
});
const interest: Fact = {
  key: makeInterestFactKey("bank"),
  category: "investment_income",
  value: { payerName: "Bank", box1: 500 },
};

const bound = (facts: Fact[]) =>
  magiUpperBound(makeResolverInputs({ facts, decisions: [] }), false);

describe("Form 8960 MAGI upper bound and a statutory employee", () => {
  it("counts a statutory employee's box 1 once, as the business's line 1", () => {
    // Wages 60,000 + the statutory Schedule C's 150,000 + interest 500.
    expect(bound([w2("acme", 60000), w2("insure", 150000, true), interest])).toBe(210500);
  });
});
