/*
 * Source: irs-1040sa-inst-2025::sec::line-8::b03, b04 (the $750,000 and
 * $1,000,000 limits; Pub. 936 with the box checked), ::sec::line-8a::b01, and
 * Pub. 936 Table 1 (irs-pub-936-2025::sec::part-i-qualified-loan-limit::b01,
 * ::sec::part-ii-deductible-home-mortgage-interest::b01). Law audit findings
 * schedule-a-F4, F5 and F6.
 */

import { describe, expect, it } from "vitest";
import { MORTGAGE_KEYS } from "../../../../src/facts/index.js";
import {
  deductibleShare,
  qualifiedLoanLimit,
} from "../../../../src/federal/schedule-a/homeMortgageLimit.js";
import { resolveScheduleAInfo } from "../../../../src/federal/schedule-a/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };
type Decision = { decisionKey: string; decision: unknown };

const fact = (key: string, value: unknown): Fact => ({ key, category: "mortgage", value });
const ITEMIZED: Decision = { decisionKey: "decisions.itemize_vs_standard", decision: "itemized" };
const SEPARATE: Decision = {
  decisionKey: "decisions.scope.filing_status",
  decision: "married_filing_separately",
};
const resolve = (facts: Fact[], decisions: Decision[] = []) =>
  resolveScheduleAInfo(makeResolverInputs({ facts, decisions: [ITEMIZED, ...decisions] }));
const asked = (info: ReturnType<typeof resolve>) => info.missingInputs?.["schedule-a"] ?? [];

const TABLE_1 = [
  MORTGAGE_KEYS.averageBalanceGrandfathered,
  MORTGAGE_KEYS.averageBalanceAcquisitionBefore2018,
  MORTGAGE_KEYS.averageBalanceAcquisitionAfter2017,
  MORTGAGE_KEYS.averageBalanceAllMortgages,
];

const balances = (grandfathered: number, before: number, after: number, all: number) => [
  fact(MORTGAGE_KEYS.averageBalanceGrandfathered, grandfathered),
  fact(MORTGAGE_KEYS.averageBalanceAcquisitionBefore2018, before),
  fact(MORTGAGE_KEYS.averageBalanceAcquisitionAfter2017, after),
  fact(MORTGAGE_KEYS.averageBalanceAllMortgages, all),
];

const loan1098 = (interest: number, principal: number, date?: string) => [
  fact(MORTGAGE_KEYS.interestForm1098, interest),
  fact(MORTGAGE_KEYS.outstandingPrincipalForm1098, principal),
  ...(date ? [fact(MORTGAGE_KEYS.originationDateForm1098, date)] : []),
];

describe("Pub. 936 Table 1", () => {
  it("limits debt after December 15, 2017 to $750,000 (lines 7 to 11)", () => {
    const table = {
      grandfathered: 0,
      acquisitionBefore2018: 0,
      acquisitionAfter2017: 880000,
      allMortgages: 880000,
    };
    expect(qualifiedLoanLimit(table, false)).toBe(750000);
    expect(deductibleShare(table, false)).toBe(0.852);
    expect(qualifiedLoanLimit(table, true)).toBe(375000);
  });

  it("keeps $1,000,000 for earlier debt, and line 6 when it is $750,000 or more", () => {
    const table = {
      grandfathered: 0,
      acquisitionBefore2018: 900000,
      acquisitionAfter2017: 200000,
      allMortgages: 1100000,
    };
    expect(qualifiedLoanLimit(table, false)).toBe(900000);
    expect(deductibleShare(table, false)).toBe(0.818);
  });

  it("lets earlier debt under $750,000 make room for later debt up to $750,000 in all", () => {
    const table = {
      grandfathered: 0,
      acquisitionBefore2018: 300000,
      acquisitionAfter2017: 600000,
      allMortgages: 900000,
    };
    expect(qualifiedLoanLimit(table, false)).toBe(750000);
  });

  it("allows all the interest when line 11 is at least line 12", () => {
    const table = {
      grandfathered: 0,
      acquisitionBefore2018: 0,
      acquisitionAfter2017: 400000,
      allMortgages: 400000,
    };
    expect(deductibleShare(table, false)).toBe(1);
  });
});

describe("schedule-a-F4: a loan over the limit", () => {
  it("asks the Table 1 balances for a $900,000 loan from 2021", () => {
    const info = resolve(loan1098(45000, 900000, "10/10/2021"));
    expect(info.mortgageInterestForm1098).toBeUndefined();
    expect(info.mortgageInterestWaits).toBe(true);
    for (const key of TABLE_1) expect(asked(info)).toContain(key);
  });

  it("deducts line 11 ÷ line 12 of the interest once the balances are stated", () => {
    const info = resolve([
      ...loan1098(45000, 900000, "10/10/2021"),
      ...balances(0, 0, 880000, 880000),
    ]);
    // 750,000 ÷ 880,000 = 0.852; 45,000 × 0.852 = 38,340.
    expect(info.mortgageInterestForm1098).toBe(38340);
    expect(info.mortgageLimitShare).toBe(0.852);
    expect(info.mortgageInterestWaits).toBe(false);
    for (const key of TABLE_1) expect(asked(info)).not.toContain(key);
  });

  it("deducts all of a loan refinanced in 2021 from debt taken out before 2018 (line 2)", () => {
    const info = resolve([
      ...loan1098(45000, 900000, "10/10/2021"),
      ...balances(0, 880000, 0, 880000),
    ]);
    expect(info.mortgageInterestForm1098).toBe(45000);
  });

  it("halves the limits for married filing separately", () => {
    const info = resolve(loan1098(20000, 400000, "10/10/2021"), [SEPARATE]);
    expect(asked(info)).toContain(MORTGAGE_KEYS.averageBalanceAllMortgages);
  });

  it("allows $1,000,000 for a loan taken out on or before December 15, 2017", () => {
    const info = resolve(loan1098(30000, 850000, "12/15/2017"));
    expect(info.mortgageInterestForm1098).toBe(30000);
    expect(asked(info)).not.toContain(MORTGAGE_KEYS.averageBalanceAllMortgages);
  });

  it("reads the origination date in ISO form too", () => {
    expect(resolve(loan1098(36000, 900000, "2016-06-01")).mortgageInterestForm1098).toBe(36000);
  });

  it("asks for the origination date between the two limits", () => {
    const info = resolve(loan1098(30000, 850000));
    expect(info.mortgageInterestForm1098).toBeUndefined();
    expect(info.mortgageInterestWaits).toBe(true);
    expect(asked(info)).toContain(MORTGAGE_KEYS.originationDateForm1098);
  });

  it("passes the interest through under the $750,000 limit, asking nothing more", () => {
    const info = resolve(loan1098(8059, 245552));
    expect(info.mortgageInterestForm1098).toBe(8059);
    expect(info.mortgageLimitShare).toBe(1);
    for (const key of TABLE_1) expect(asked(info)).not.toContain(key);
  });

  it("waits while the principal is unanswered", () => {
    const info = resolve([fact(MORTGAGE_KEYS.interestForm1098, 8059)]);
    expect(info.mortgageInterestForm1098).toBeUndefined();
    expect(info.mortgageInterestWaits).toBe(true);
    expect(asked(info)).toContain(MORTGAGE_KEYS.outstandingPrincipalForm1098);
  });

  it("needs no principal for an interest of 0: a renter's line is 0", () => {
    const info = resolve([fact(MORTGAGE_KEYS.interestForm1098, 0)]);
    expect(info.mortgageInterestForm1098).toBe(0);
    expect(info.mortgageInterestWaits).toBe(false);
    expect(asked(info)).not.toContain(MORTGAGE_KEYS.outstandingPrincipalForm1098);
  });
});

describe("schedule-a-F5: the line 8b loans count toward the limit", () => {
  const twoLoans = [
    ...loan1098(35000, 700000, "06/01/2022"),
    fact(MORTGAGE_KEYS.interestNotForm1098, 20000),
    fact(MORTGAGE_KEYS.principalNotForm1098, 400000),
  ];

  it("asks Table 1 when the two loans together pass $750,000", () => {
    const info = resolve(twoLoans);
    expect(info.mortgageInterestForm1098).toBeUndefined();
    expect(info.mortgageInterestNotForm1098).toBeUndefined();
    expect(info.mortgageInterestWaits).toBe(true);
    for (const key of TABLE_1) expect(asked(info)).toContain(key);
  });

  it("limits lines 8a and 8b by the same decimal", () => {
    const info = resolve([...twoLoans, ...balances(0, 0, 1100000, 1100000)]);
    // 750,000 ÷ 1,100,000 = 0.682: 35,000 × 0.682 = 23,870 and 20,000 × 0.682 = 13,640.
    expect(info.mortgageInterestForm1098).toBe(23870);
    expect(info.mortgageInterestNotForm1098).toBe(13640);
  });

  it("asks the line 8b loans' principal with their interest", () => {
    const info = resolve([
      ...loan1098(12000, 300000),
      fact(MORTGAGE_KEYS.interestNotForm1098, 5000),
    ]);
    expect(asked(info)).toContain(MORTGAGE_KEYS.principalNotForm1098);
    expect(info.mortgageInterestWaits).toBe(true);
  });

  it("takes all the interest when the loans together are within $750,000", () => {
    const info = resolve([
      ...loan1098(12000, 300000),
      fact(MORTGAGE_KEYS.interestNotForm1098, 5000),
      fact(MORTGAGE_KEYS.principalNotForm1098, 100000),
      fact(MORTGAGE_KEYS.pointsNotForm1098, 900),
    ]);
    expect(info.mortgageInterestForm1098).toBe(12000);
    expect(info.mortgageInterestNotForm1098).toBe(5000);
    expect(info.pointsNotForm1098).toBe(900);
    expect(asked(info)).not.toContain(MORTGAGE_KEYS.averageBalanceAllMortgages);
  });
});

describe("schedule-a-F6: proceeds not used for the home", () => {
  const heloc = [
    ...loan1098(7000, 100000, "04/01/2023"),
    fact(MORTGAGE_KEYS.form1098ProceedsNotAllForHome, true),
  ];

  it("asks Table 1 for a home equity loan used for a car and tuition", () => {
    const info = resolve(heloc);
    expect(info.mortgageInterestWaits).toBe(true);
    for (const key of TABLE_1) expect(asked(info)).toContain(key);
  });

  it("deducts nothing when none of the debt is home acquisition debt", () => {
    const info = resolve([...heloc, ...balances(0, 0, 0, 98000)]);
    expect(info.mortgageInterestForm1098).toBe(0);
    expect(info.mortgageInterestWaits).toBe(false);
  });

  it("deducts the home's part of a cash-out refinance", () => {
    // 300,000 of the 400,000 average balance bought the home: 0.75 × 20,000.
    const info = resolve([
      ...loan1098(20000, 410000, "04/01/2023"),
      fact(MORTGAGE_KEYS.form1098ProceedsNotAllForHome, true),
      ...balances(0, 0, 300000, 400000),
    ]);
    expect(info.mortgageInterestForm1098).toBe(15000);
  });
});
