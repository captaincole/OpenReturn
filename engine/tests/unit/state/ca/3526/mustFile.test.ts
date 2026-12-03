/*
 * Who files FTB 3526 (law audit 3526-F1 and 3526-F2):
 * ca-3526-inst-2025::sec::b-who-must-file::b01 (the exception) and
 * ::face-page-1::b01 ("Attach to Form 540, Form 540NR, or Form 541").
 */

import { describe, expect, it } from "vitest";
import {
  CA_MISC_DEDUCTION_KEYS,
  INVESTMENT_INTEREST_KEYS as KEYS,
  makeInterestFactKey,
  makeRentalFactKey,
} from "../../../../../src/facts/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { resolve3526Info } from "../../../../../src/state/ca/3526/resolveInfo.js";

type Fact = { key: string; category: string; value: unknown };

const CA_RETURN = [{ decisionKey: "decisions.scope.must_file_ca_540", decision: true }];

const interest: Fact = {
  key: makeInterestFactKey("bank"),
  category: "investment_income",
  value: { payerName: "Bank", box1: 10000 },
};
const answer = (key: string, value: number, category = "investment_income"): Fact => ({
  key,
  category,
  value,
});
/* $10,000 of interest, $8,000 of interest paid, no carryovers, no other expenses: the exception holds. */
const COVERED: Fact[] = [
  interest,
  answer(KEYS.expensePaid, 8000),
  answer(KEYS.disallowedCarryover, 0),
  answer(KEYS.caDisallowedCarryover, 0),
  answer(KEYS.investmentExpenses, 0),
];

const filesWith = (facts: Fact[], decisions = CA_RETURN) =>
  resolve3526Info(makeResolverInputs({ facts, decisions })).mustFile?.["form-3526"]?.value;

describe("3526-F1: the Who Must File exception", () => {
  it("holds for interest that covers the expense", () => {
    expect(filesWith(COVERED)).toBe(false);
  });

  it("fails with California investment fees, which California still deducts", () => {
    const fees = answer(CA_MISC_DEDUCTION_KEYS.investmentFees, 5000, "other");
    expect(filesWith([...COVERED, fees])).toBe(true);
  });

  it("fails with a portfolio royalty: not interest or dividends", () => {
    const royalty: Fact = {
      key: makeRentalFactKey("royalty"),
      category: "rental",
      value: { propertyType: "royalties", royaltiesReceived: 500, royaltyActivity: "portfolio" },
    };
    expect(filesWith([...COVERED, royalty])).toBe(true);
  });
});

describe("3526-F2: FTB 3526 goes with Form 540", () => {
  it("does not file on a return with no Form 540", () => {
    // $20,000 paid against $10,000 of interest: the deduction is limited, so the form is needed.
    const limited = [
      ...COVERED.filter((fact) => fact.key !== KEYS.expensePaid),
      answer(KEYS.expensePaid, 20000),
    ];
    expect(filesWith(limited)).toBe(true);
    expect(filesWith(limited, [])).toBe(false);
  });

  it("asks for the interest paid and the other expenses while the form files", () => {
    const info = resolve3526Info(
      makeResolverInputs({
        facts: [interest, answer(KEYS.caDisallowedCarryover, 900)],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3526"]?.value).toBe(true);
    expect(info.missingInputs?.["form-3526"]).toEqual([KEYS.expensePaid, KEYS.investmentExpenses]);
  });
});
