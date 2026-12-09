/*
 * FTB 3523's pure arithmetic. The instructions publish two examples with
 * numbers, both for the section 280C(c) reduction of a pass-through credit
 * (ca-3523-inst-2025::sec::line-17b::b02, ::b03); the rest are limit tests and
 * hand-worked cases.
 */

import { describe, expect, it } from "vitest";
import {
  ASC_NO_HISTORY_RATE,
  BUSINESS_CREDIT_LIMIT,
  californiaFixedBase,
  fixedBaseText,
  limitCanBind,
  line35,
  line38,
  line42,
  passiveResearchLimited,
  passThroughShare,
  qualifiedExpenseLines,
  reducedCredit,
  regularCreditLines,
  section41gLimit,
  simplifiedCreditLines,
  type RegularCreditLines,
} from "../../../../../src/state/ca/3523/lines.js";

const regular = (lines: ReturnType<typeof regularCreditLines>) => lines as RegularCreditLines;

describe("the published examples (ca-3523-inst-2025::sec::line-17b)", () => {
  it("Example 1 (b02): John's $3,000 pass-through credit at 87.7% is $2,631", () => {
    expect(reducedCredit(3000 * 1.0)).toBe(2631);
  });

  it("Example 2 (b03): Partner A's half of $2,000 at 87.7% is $877", () => {
    expect(reducedCredit(2000 * 0.5)).toBe(877);
  });

  it("a K-1 that notes the reduction gets Example 1's $2,631 on line 32", () => {
    const share = passThroughShare({ credit: 3000, k1NotesReduction: true }, 1_000_000);
    expect(share.line32).toBe(2631);
  });
});

describe("lines 5 to 9", () => {
  it("contract research: 65% of other research and 75% of consortium payments, rounded once", () => {
    const lines = qualifiedExpenseLines({ consortium: 1001, otherContract: 1001 });
    // 750.75 + 650.65 = 1,401.40 → 1,401 (each rounded alone would be 751 + 651 = 1,402).
    expect(lines.contractResearch).toBe(1401);
    expect(lines.total).toBe(1401);
  });

  it("line 9 is the sum of lines 5 to 8", () => {
    const lines = qualifiedExpenseLines({
      wages: 150000,
      supplies: 20000,
      computerRental: 6000,
      consortium: 10000,
      otherContract: 30000,
    });
    expect(lines).toEqual({
      wages: 150000,
      supplies: 20000,
      computerRental: 6000,
      contractResearch: 27000,
      total: 203000,
    });
  });

  it("no contract research leaves line 8 blank", () => {
    expect(qualifiedExpenseLines({ wages: 100 }).contractResearch).toBeUndefined();
  });
});

describe("Section A, the regular credit", () => {
  const paid = {
    wages: 150000,
    supplies: 20000,
    computerRental: 6000,
    consortium: 10000,
    otherContract: 30000,
  };
  const startUp = { kind: "start_up" as const, yearWithQres: 4 };

  it("ragan's hand check: 3% of $355,000, then 15% of the smaller of lines 13 and 14", () => {
    const lines = regular(
      regularCreditLines({
        paid,
        fixedBase: startUp,
        grossReceiptsPriorYears: [300000, 340000, 380000, 400000],
        reduced: false,
      }),
    );
    expect(lines.line10).toBe(0.03);
    expect(lines.line11).toBe(355000);
    expect(lines.line12).toBe(10650);
    expect(lines.line13).toBe(192350);
    expect(lines.line14).toBe(101500);
    expect(lines.line15).toBe(101500);
    expect(lines.line16).toBe(15225);
    expect(lines.line17a).toBe(15225);
    expect(lines.line17b).toBeUndefined();
  });

  it("the reduced credit: line 17b is 87.7% of line 17a", () => {
    const lines = regular(
      regularCreditLines({
        paid,
        fixedBase: startUp,
        grossReceiptsPriorYears: [355000],
        reduced: true,
      }),
    );
    expect(lines.line17a).toBe(15225);
    expect(lines.line17b).toBe(13352);
  });

  it("the base amount over the QREs: line 13 is 0 and so is the credit", () => {
    const lines = regular(
      regularCreditLines({
        paid: { wages: 10000 },
        fixedBase: {
          kind: "existing",
          qualifiedResearchExpenses1984To1988: 15,
          grossReceipts1984To1988: 100,
        },
        grossReceiptsPriorYears: [1_000_000],
        reduced: false,
      }),
    );
    expect(lines.line12).toBe(150000);
    expect(lines.line13).toBe(0);
    expect(lines.line15).toBe(0);
    expect(lines.line17a).toBe(0);
  });

  it("line 15 is never more than 50% of the QREs (line 14)", () => {
    const lines = regular(
      regularCreditLines({
        paid: { wages: 80000 },
        fixedBase: startUp,
        grossReceiptsPriorYears: [0],
        reduced: false,
      }),
    );
    expect(lines.line13).toBe(80000);
    expect(lines.line15).toBe(40000);
    expect(lines.line16).toBe(6000);
  });
});

describe("line 10, the fixed-base percentage", () => {
  it("an existing company's ratio rounds to four places", () => {
    const rate = californiaFixedBase({
      kind: "existing",
      qualifiedResearchExpenses1984To1988: 123456,
      grossReceipts1984To1988: 4_000_000,
    });
    expect(rate).toBe(0.0309);
    expect(fixedBaseText(rate as number)).toBe("3.09");
  });

  it("is never more than 16%", () => {
    const rate = californiaFixedBase({
      kind: "existing",
      qualifiedResearchExpenses1984To1988: 300,
      grossReceipts1984To1988: 1000,
    });
    expect(rate).toBe(0.16);
  });

  it("a start-up's first five years are 3%", () => {
    expect(californiaFixedBase({ kind: "start_up", yearWithQres: 5 })).toBe(0.03);
  });

  it("a start-up in its sixth year with no California gross receipts uses 16% (line-10::b02)", () => {
    const baseYears = [
      { qualifiedResearchExpenses: 50000, grossReceipts: 0 },
      { qualifiedResearchExpenses: 60000, grossReceipts: 0 },
    ];
    expect(californiaFixedBase({ kind: "start_up", yearWithQres: 6, baseYears })).toBe(0.16);
  });
});

describe("Section B, the alternative simplified credit", () => {
  it("3% of the QREs over half the 3-year average", () => {
    const lines = simplifiedCreditLines({
      paid: { wages: 90000, supplies: 10000 },
      priorThreeYearsQres: [60000, 72000, 84000],
      reduced: false,
    });
    expect(lines.line27).toBe(216000);
    expect(lines.line28).toBe(36000);
    expect(lines.line29).toBe(64000);
    expect(lines.line30).toBe(1920);
    expect(lines.line31a).toBe(1920);
    expect(lines.line31b).toBeUndefined();
  });

  it("a preceding year with no QREs skips lines 28 and 29: 1.3% of line 26", () => {
    const lines = simplifiedCreditLines({
      paid: { wages: 100000 },
      priorThreeYearsQres: [0, 50000, 70000],
      reduced: true,
    });
    expect(lines.line27).toBe(120000);
    expect(lines.line28).toBeUndefined();
    expect(lines.line29).toBeUndefined();
    expect(ASC_NO_HISTORY_RATE).toBe(0.013);
    expect(lines.line30).toBe(1300);
    expect(lines.line31b).toBe(1140);
  });

  it("QREs at or under half the average: line 29 is 0", () => {
    const lines = simplifiedCreditLines({
      paid: { wages: 30000 },
      priorThreeYearsQres: [60000, 60000, 60000],
      reduced: false,
    });
    expect(lines.line29).toBe(0);
    expect(lines.line31a).toBe(0);
  });
});

describe("the IRC section 41(g) limit (line-32::b03, ::b04)", () => {
  const tax = { taxableIncome: 195910, regularTax: 14505, alternativeMinimumTax: 0 };

  it("ragan's hand check: 20,000 / 195,910 of $14,505", () => {
    expect(section41gLimit(20000, tax)).toBe(1481);
  });

  it("the share is never more than 100%", () => {
    expect(section41gLimit(400000, tax)).toBe(14505);
  });

  it("adds the alternative minimum tax to the regular tax", () => {
    expect(section41gLimit(400000, { ...tax, alternativeMinimumTax: 1000 })).toBe(15505);
  });

  it("no income from the interest, or none on the return: no credit this year", () => {
    expect(section41gLimit(0, tax)).toBe(0);
    expect(section41gLimit(-5000, tax)).toBe(0);
    expect(section41gLimit(20000, { ...tax, taxableIncome: 0 })).toBe(0);
  });

  it("a credit under the limit is taken whole; the carryover takes what the limit has left", () => {
    expect(
      passThroughShare({ credit: 1000, k1NotesReduction: false, carryover: 800 }, 1500),
    ).toEqual({ credit: 1000, line32: 1000, line37: 500 });
  });

  it("a credit over the limit is cut to it, and its carryover gets nothing this year", () => {
    expect(
      passThroughShare({ credit: 2000, k1NotesReduction: false, carryover: 500 }, 1481),
    ).toEqual({ credit: 2000, line32: 1481, line37: 0 });
  });

  it("passiveResearchLimited caps each activity separately and shares one limit across rows of the same activity", () => {
    /*
     * Partnership A (20,000 income): limit 1,481; two rows sum to 1,700 -> capped once at 1,481.
     * Partnership B (0 income): limit 0; $3,000 credit -> 0.
     */
    expect(
      passiveResearchLimited(
        [
          { activityName: "Partnership A", amount: 1200, attributableTaxableIncome: 20000 },
          { activityName: "Partnership A", amount: 500, attributableTaxableIncome: 20000 },
          { activityName: "Partnership B", amount: 3000, attributableTaxableIncome: 0 },
        ],
        tax,
      ),
    ).toBe(1481);
  });
});

describe("Section C and Part II", () => {
  it("line 35 is line 33 less line 34, and line 38 adds 35 to 37", () => {
    expect(line35(16706, 0)).toBe(16706);
    expect(line35(3700, 3700)).toBe(0);
    expect(line38(16706, 0, 1000)).toBe(17706);
  });

  it("line 42 is line 38 less lines 39 to 41, never below 0", () => {
    expect(line42(17706, 14505, 0, 0)).toBe(3201);
    expect(line42(1000, 1000, 0, 0)).toBe(0);
  });

  it("the $5,000,000 limit binds only above it", () => {
    expect(limitCanBind(BUSINESS_CREDIT_LIMIT)).toBe(false);
    expect(limitCanBind(BUSINESS_CREDIT_LIMIT + 1)).toBe(true);
  });
});
