/*
 * Form 5471's pure arithmetic (federal/5471/lines.ts): the schedules each
 * category completes, item B, the Schedule C and F totals, and the Schedule I
 * amounts that reach Schedule 1. The instructions publish no example with
 * numbers for these lines; the category examples are their own tests.
 */

import { describe, expect, it } from "vitest";
import {
  balanceSheetTotals,
  checkedCategories,
  dividendsAmount,
  incomeStatementTotals,
  line8nAmount,
  requiredSchedules,
} from "../../../../src/federal/5471/lines.js";

const ALL = {
  scheduleA: true,
  scheduleBPartI: true,
  scheduleBPartII: true,
  schedulesCAndF: true,
  scheduleG: true,
  scheduleI: true,
};
const NONE = {
  scheduleA: false,
  scheduleBPartI: false,
  scheduleBPartII: false,
  schedulesCAndF: false,
  scheduleG: false,
  scheduleI: false,
};

describe("the schedules each category completes (the chart on page 8 of the instructions)", () => {
  it("sole owner of a CFC (Categories 4 and 5a) completes all six pages (irs-5471-inst-2025::sec::who-must-file::b01)", () => {
    expect(requiredSchedules(["4", "5a"], false)).toEqual(ALL);
  });

  it("the 5b filer of the U/FS example completes Schedule I but not Schedule G (::category-5-filers::b05, ::schedule-g::b01)", () => {
    expect(requiredSchedules(["5b"], false)).toEqual({ ...NONE, scheduleI: true });
  });

  it("the 5c filer of the D/FS example completes Schedule B Part II and Schedule G, not Schedule I (::category-5-filers::b07)", () => {
    expect(requiredSchedules(["5c"], false)).toEqual({
      ...NONE,
      scheduleBPartII: true,
      scheduleG: true,
    });
  });

  it("a Category 5a filer completes Schedule B Part II, Schedule G and Schedule I", () => {
    expect(requiredSchedules(["5a"], false)).toEqual({
      ...NONE,
      scheduleBPartII: true,
      scheduleG: true,
      scheduleI: true,
    });
  });

  it("a Category 3 filer completes Schedules A, B, C, F and G, not Schedule I", () => {
    expect(requiredSchedules(["3"], false)).toEqual({ ...ALL, scheduleI: false });
  });

  it("a Category 2 officer or director and a 1b filer complete page 1 only", () => {
    expect(requiredSchedules(["2"], false)).toEqual(NONE);
    expect(requiredSchedules(["1b"], false)).toEqual(NONE);
  });

  it("Categories 1a and 1c complete Schedule B Part II; 1c also Schedule G", () => {
    expect(requiredSchedules(["1a"], false)).toEqual({ ...NONE, scheduleBPartII: true });
    expect(requiredSchedules(["1c"], false)).toEqual({
      ...NONE,
      scheduleBPartII: true,
      scheduleG: true,
    });
  });

  it("a dormant corporation's summary filing completes page 1 only (::dormant-foreign-corporations::b01)", () => {
    expect(requiredSchedules(["4", "5a"], true)).toEqual(NONE);
  });
});

describe("item B (::item-b-category-of-filer::b01)", () => {
  it("both 4 and 5a: only the box for 4", () => {
    expect([...checkedCategories(["4", "5a"])]).toEqual(["4"]);
  });

  it("5a without 4 stays checked, with the other boxes", () => {
    expect([...checkedCategories(["3", "5a"])].sort()).toEqual(["3", "5a"]);
  });
});

describe("Schedule C totals", () => {
  const column = {
    grossReceipts: 1000,
    returnsAndAllowances: 100,
    costOfGoodsSold: 300,
    dividends: 10,
    interest: 20,
    grossRents: 30,
    grossRoyalties: 40,
    capitalAssetGainOrLoss: -50,
    currencyGainUnrealized: 5,
    currencyGainRealized: -7,
    otherIncome: 2,
    compensation: 100,
    rentsPaid: 20,
    royaltiesPaid: 10,
    interestPaid: 15,
    depreciation: 25,
    depletion: 5,
    taxes: 8,
    otherDeductions: 17,
    unusualItems: -30,
    incomeTaxCurrent: 60,
    incomeTaxDeferred: -10,
    translationAdjustments: 12,
    otherComprehensiveIncome: 4,
    incomeTaxOnOtherComprehensiveIncome: 3,
  };

  it("each total is the sum of its parts, as printed", () => {
    const totals = incomeStatementTotals(column);
    expect(totals.line1c).toBe(900);
    expect(totals.line3).toBe(600);
    expect(totals.line10).toBe(600 + 10 + 20 + 30 + 40 - 50 + 5 - 7 + 2);
    expect(totals.line18).toBe(100 + 20 + 10 + 15 + 25 + 5 + 8 + 17);
    expect(totals.line19).toBe(totals.line10 - totals.line18);
    expect(totals.line24).toBe(12 + 4 - 3);
  });

  it("line 22 subtracts an income tax expense and adds a benefit (::line-21::b01)", () => {
    const totals = incomeStatementTotals(column);
    // 21a is an expense of 60; 21b is a benefit of 10.
    expect(totals.line22).toBe(totals.line19 - 30 - 60 + 10);
  });

  it("a column with no amounts totals 0 (a required schedule files with zero amounts, ::who-must-file::b01)", () => {
    expect(incomeStatementTotals({})).toEqual({
      line1c: 0,
      line3: 0,
      line10: 0,
      line18: 0,
      line19: 0,
      line22: 0,
      line24: 0,
    });
  });
});

describe("Schedule F totals", () => {
  it("line 14 subtracts lines 2b, 9b, 10b and 12d; line 24 subtracts line 23", () => {
    const totals = balanceSheetTotals({
      cash: 100,
      tradeReceivables: 50,
      badDebtAllowance: 5,
      depreciableAssets: 200,
      accumulatedDepreciation: 80,
      depletableAssets: 40,
      accumulatedDepletion: 10,
      goodwill: 30,
      organizationCosts: 4,
      otherIntangibles: 6,
      accumulatedAmortization: 12,
      accountsPayable: 70,
      commonStock: 100,
      retainedEarnings: 168,
      treasuryStock: 15,
    });
    expect(totals.line14).toBe(100 + 50 - 5 + 200 - 80 + 40 - 10 + 30 + 4 + 6 - 12);
    expect(totals.line24).toBe(70 + 100 + 168 - 15);
  });

  it("an empty balance sheet totals 0", () => {
    expect(balanceSheetTotals({})).toEqual({ line14: 0, line24: 0 });
  });
});

describe("Schedule I amounts on Schedule 1", () => {
  it("line 8n adds lines 1b to 1h, 2 and 4 (decision 5471-2), rounding each", () => {
    expect(
      line8nAmount({
        hybridDividendSubpartF: 1,
        tieredExtraordinaryDisposition: 2,
        tieredExtraordinaryReduction: 3,
        foreignPersonalHoldingCompanyIncome: 1000.4,
        foreignBaseCompanySalesIncome: 2000.5,
        foreignBaseCompanyServicesIncome: 300,
        otherSubpartFIncome: 40,
        section956Amount: 5000,
        factoringIncome: 4000,
      }),
    ).toBe(1 + 2 + 3 + 1000 + 2001 + 300 + 40 + 5000 + 4000);
  });

  it("line 8n leaves out the dividends and the line 6 exchange gain", () => {
    expect(line8nAmount({ otherDividends: 900, ptepExchangeGainOrLoss: 70 })).toBe(0);
  });

  it("the dividends are lines 5a through 5e", () => {
    expect(
      dividendsAmount({
        section245AEligibleDividends: 1,
        extraordinaryDispositionDividends: 2,
        extraordinaryReductionDividends: 3,
        section245AeDividends: 4,
        otherDividends: 500,
      }),
    ).toBe(510);
  });
});
