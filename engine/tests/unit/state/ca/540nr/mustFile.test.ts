/*
 * Who files Form 540NR when no decision says so (state/ca/540nr/mustFile.ts):
 * a nonresident "received income in 2025 with sources in California"
 * (ca-540nr-booklet-2025::sec::do-i-have-to-file::b01), or owes a tax the
 * booklet lists, "Recapture taxes" among them
 * (::other-situations-when-you-must-file::b01). Either one is asked; a
 * resident is never asked.
 */

import { describe, expect, it } from "vitest";
import {
  CA_COMPETES_KEYS,
  CA_HISTORIC_REHAB_KEYS,
  makeCaApportioningBusinessKey,
  makeGamblingWinningsFactKey,
  makeInterestFactKey,
  makeMiscIncomeFactKey,
  makeNonemployeeCompensationFactKey,
  makePaymentTransactionsFactKey,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
} from "../../../../../src/facts/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { form540NRMustFile } from "../../../../../src/state/ca/540nr/mustFile.js";

type Fact = { key: string; category: string; value: unknown };

const RESIDENCY = "decisions.scope.ca_residency";

function mustFile(facts: Fact[], residency: string | null = "non_resident") {
  const decisions = residency === null ? [] : [{ decisionKey: RESIDENCY, decision: residency }];
  return form540NRMustFile(makeResolverInputs({ facts, decisions })).value;
}

const w2 = (box15: string, box16: number, box17 = 0): Fact => ({
  key: makeW2FactKey("pine-ridge"),
  category: "wages",
  value: { box1: box16, box15, box16, box17 },
});

describe("a nonresident's California wages", () => {
  it("a W-2 whose box 15 is 'CA' with wages is asked", () => {
    expect(mustFile([w2("CA", 60000)])).toBeUndefined();
  });
  it("a W-2 whose box 15 carries the employer's state ID ('CA 123-4567-8') is asked", () => {
    expect(mustFile([w2("CA 123-4567-8", 60000)])).toBeUndefined();
  });
  it("a W-2 of another state does not file", () => {
    expect(mustFile([w2("OR", 60000)])).toBe(false);
  });
});

describe("a nonresident's California information returns", () => {
  it("a 1099-NEC with California state income (box 7) is asked", () => {
    const nec: Fact = {
      key: makeNonemployeeCompensationFactKey("bay-studio", "n1"),
      category: "self_employment",
      value: { box1: 60000, box6: "CA 123456789", box7: 60000 },
    };
    expect(mustFile([w2("OR", 1000), nec])).toBeUndefined();
  });
  it("a 1099-MISC with California state income (box 18) is asked", () => {
    const misc: Fact = {
      key: makeMiscIncomeFactKey("coast-royalties"),
      category: "other",
      value: { box2: 4000, box17: "CA", box18: 4000 },
    };
    expect(mustFile([misc])).toBeUndefined();
  });
  it("a 1099-R with a California state distribution (box 16) is asked", () => {
    const pension: Fact = {
      key: makeRetirementDistributionFactKey("golden-pension", "r1"),
      category: "retirement",
      value: { box1: 9000, box2a: 9000, box15: "CA", box16: 9000 },
    };
    expect(mustFile([pension])).toBeUndefined();
  });
  it("a W-2G with California winnings (box 14) is asked", () => {
    const w2g: Fact = {
      key: makeGamblingWinningsFactKey("tahoe-casino", "g1"),
      category: "other",
      value: { box1: 5000, box13: "CA", box14: 5000 },
    };
    expect(mustFile([w2g])).toBeUndefined();
  });
  it("a 1099-INT or 1099-K with California tax withheld is asked", () => {
    const int: Fact = {
      key: makeInterestFactKey("delta-bank"),
      category: "investment_income",
      value: { box1: 300, box15: "CA", box17: 20 },
    };
    const payments: Fact = {
      key: makePaymentTransactionsFactKey("pay-co", "k1"),
      category: "self_employment",
      value: { box1a: 30000, box6: "CA", box8: 400 },
    };
    expect(mustFile([int])).toBeUndefined();
    expect(mustFile([payments])).toBeUndefined();
  });
  it("a form with another state, or California with no amount, does not file", () => {
    const nec: Fact = {
      key: makeNonemployeeCompensationFactKey("bay-studio", "n1"),
      category: "self_employment",
      value: { box1: 60000, box6: "OR", box7: 60000 },
    };
    const misc: Fact = {
      key: makeMiscIncomeFactKey("coast-royalties"),
      category: "other",
      value: { box2: 4000, box17: "CA" },
    };
    expect(mustFile([nec, misc])).toBe(false);
  });
});

describe("a nonresident who owes a credit recapture", () => {
  it("an FTB 3835 recapture event is asked", () => {
    const recapture: Fact = {
      key: CA_HISTORIC_REHAB_KEYS.recapture,
      category: "state_local_tax",
      value: { event: "residence_not_principal", creditAllowed: 2000 },
    };
    expect(mustFile([w2("OR", 50000), recapture])).toBeUndefined();
  });
  it("an FTB 3531 recapture of a credit used before is asked", () => {
    const recapture: Fact = {
      key: CA_COMPETES_KEYS.recapture,
      category: "state_local_tax",
      value: { recaptured: 2000, previouslyUsed: 2000 },
    };
    expect(mustFile([recapture])).toBeUndefined();
  });
  it("an FTB 3531 recapture of a credit never used is no tax: does not file", () => {
    const recapture: Fact = {
      key: CA_COMPETES_KEYS.recapture,
      category: "state_local_tax",
      value: { recaptured: 2000, previouslyUsed: 0 },
    };
    expect(mustFile([recapture])).toBe(false);
  });
});

describe("a nonresident's apportioning business (Schedule R)", () => {
  const apportioning = (value: unknown): Fact => ({
    key: makeCaApportioningBusinessKey("survey"),
    category: "state_local_tax",
    value,
  });

  it("positive California sales ask Cade for Form 540NR", () => {
    const biz = apportioning({
      businessIncome: 200_000,
      qualifiedBusinessActivity: false,
      sales: { otherReceiptsEverywhere: 500_000, servicesCalifornia: 250_000 },
    });
    expect(mustFile([biz])).toBeUndefined();
  });

  it("a three-factor business with California payroll or property and positive income asks Cade", () => {
    const biz = apportioning({
      businessIncome: 100_000,
      qualifiedBusinessActivity: true,
      sales: { tangibleEverywhere: 400_000 },
      property: {},
      payroll: { everywhere: 100_000, california: 50_000 },
    });
    expect(mustFile([biz])).toBeUndefined();
  });

  it("an apportioning business with unstated amounts asks Cade", () => {
    expect(mustFile([apportioning({ businessId: "survey" })])).toBeUndefined();
  });

  it("a complete apportioning business with no California receipts or factors does not file", () => {
    const biz = apportioning({
      businessIncome: 200_000,
      qualifiedBusinessActivity: false,
      sales: { otherReceiptsEverywhere: 500_000, servicesCalifornia: 0 },
    });
    expect(mustFile([biz])).toBe(false);
  });

  it("a full-year resident with an apportioning business is not asked for Form 540NR", () => {
    const biz = apportioning({
      businessIncome: 200_000,
      qualifiedBusinessActivity: false,
      sales: { otherReceiptsEverywhere: 500_000, servicesCalifornia: 250_000 },
    });
    expect(mustFile([biz], "full_year")).toBe(false);
  });
});

describe("a resident is never asked", () => {
  it("a full-year resident, or no residency, with California forms does not file Form 540NR", () => {
    const facts = [w2("CA 123-4567-8", 60000)];
    expect(mustFile(facts, "full_year")).toBe(false);
    expect(mustFile(facts, null)).toBe(false);
  });
});
