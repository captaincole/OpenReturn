/*
 * Form 3115 arithmetic: the published examples of the instructions, the
 * adjustment period and its edges, and the part of the adjustment for 2025.
 */

import { describe, expect, it } from "vitest";
import type { AccountingMethodChangeFactValue } from "../../../../src/facts/index.js";
import { missingAnswers } from "../../../../src/federal/3115/answers.js";
import {
  DE_MINIMIS_LIMIT,
  adjustmentPeriod,
  inventoryAdjustment,
  line26,
  scheduleALines,
  yearOfChangeAmounts,
} from "../../../../src/federal/3115/lines.js";

/* A complete automatic change, not under examination, with one statement component. */
const change = (
  fields: Partial<AccountingMethodChangeFactValue> = {},
): AccountingMethodChangeFactValue => ({
  activityKey: "business.test",
  automatic: true,
  // DCN 2 (advances made by a lawyer) names no schedule and no cut-off basis.
  dcns: ["2"],
  eligibilityRulesRestrict: false,
  allInformationProvided: true,
  correspondenceByFaxOrEmail: false,
  ceasesTradeOrBusiness: false,
  underExamination: false,
  auditProtection: "yes",
  beforeAppealsOrCourt: false,
  priorChangeWithinFiveYears: false,
  pendingRequest: false,
  proposedMethodInBooks: true,
  requestsConference: false,
  cutOffBasis: false,
  priorAdjustmentRemaining: 0,
  fullAdjustmentElection: "none",
  relatedPartyTransactions: false,
  adjustmentComponents: [{ description: "test", amount: 120000 }],
  ...fields,
});

describe("Form 3115 published examples", () => {
  it("irs-3115-inst-2025 line 25, Example 1: beginning inventory $120,000 proposed less $100,000 present is +$20,000", () => {
    const inventories = {
      subjectToSection263A: true,
      presentMethodCompliesWith263A: false,
      present: {},
      proposed: {},
      endingValuePresent: 100000,
      endingValueProposed: 120000,
      costOffsetMethod: false,
    };
    expect(inventoryAdjustment(inventories)).toBe(20000);
    const line = line26(change({ adjustmentComponents: undefined, inventories }));
    expect(line).toEqual({ kind: "amount", amount: 20000 });
  });

  it("irs-3115-inst-2025 line 25, Example 2: bonuses +$40,000 and the inventory decrease ($8,000) net to +$32,000", () => {
    const components = [
      { description: "Salary bonuses incurred under the present method only", amount: 40000 },
      { description: "Decrease in beginning inventory, January 1, 2022", amount: -8000 },
    ];
    expect(line26(change({ adjustmentComponents: components }))).toEqual({
      kind: "amount",
      amount: 32000,
    });
  });

  it("irs-3115-inst-2025 Schedule A line 2h example: ABC Corporation's change to accrual is +$120,000", () => {
    const lines = scheduleALines({
      presentMethod: "cash",
      proposedMethod: "accrual",
      // Accrued income $250,000 less the $50,000 uncollectible under the nonaccrual-experience method.
      incomeAccruedNotReceived: 200000,
      expensesAccruedNotPaid: -75000,
      other: { description: "Expenses deducted as recurring items", amount: -5000 },
      recurringItemException: true,
    });
    expect(lines.line2h).toBe(120000);
    expect(lines.line2b + lines.line2d + lines.line2e + lines.line2f).toBe(0);
  });
});

describe("Form 3115 line 26", () => {
  it("is blank on a cut-off basis, and the change puts nothing in 2025", () => {
    const cutOff = change({ cutOffBasis: true });
    expect(line26(cutOff)).toEqual({ kind: "cut_off" });
    expect(yearOfChangeAmounts(cutOff)).toEqual({
      kind: "amounts",
      adjustment: 0,
      priorRemaining: 0,
    });
  });

  it("keeps the cents of the components and rounds the total once", () => {
    const components = [
      { description: "a", amount: 1000.4 },
      { description: "b", amount: 1000.4 },
    ];
    expect(line26(change({ adjustmentComponents: components }))).toEqual({
      kind: "amount",
      amount: 2001,
    });
  });

  it("is line 2h with Schedule A, each line rounded first", () => {
    const overallMethod = {
      presentMethod: "cash" as const,
      proposedMethod: "accrual" as const,
      incomeAccruedNotReceived: 10000.5,
      expensesAccruedNotPaid: -2000.4,
      recurringItemException: false,
    };
    const lines = scheduleALines(overallMethod);
    expect(lines.line2a + lines.line2c).toBe(lines.line2h);
    expect(line26(change({ adjustmentComponents: undefined, overallMethod }))).toEqual({
      kind: "amount",
      amount: 8001,
    });
  });

  it("waits when nothing states it, or when Schedule A and a statement both do", () => {
    expect(line26(change({ adjustmentComponents: undefined })).kind).toBe("open");
    const overallMethod = {
      presentMethod: "cash" as const,
      proposedMethod: "accrual" as const,
      recurringItemException: false,
    };
    expect(line26(change({ overallMethod })).kind).toBe("open");
  });

  it("is $0 for an empty statement: a change between two permissible methods", () => {
    expect(line26(change({ adjustmentComponents: [] }))).toEqual({ kind: "amount", amount: 0 });
  });
});

describe("Form 3115 adjustment period (line-25::b01, line-28::b01)", () => {
  it("takes a negative adjustment in 1 year", () => {
    expect(adjustmentPeriod(change(), -5000)).toEqual({ kind: "years", years: 1 });
  });

  it("spreads a positive adjustment over 4 years", () => {
    expect(adjustmentPeriod(change(), 120000)).toEqual({ kind: "years", years: 4 });
    expect(yearOfChangeAmounts(change())).toEqual({
      kind: "amounts",
      adjustment: 30000,
      priorRemaining: 0,
    });
  });

  it("spreads it over 2 years under examination, unless a line 7b category keeps 4", () => {
    const exam = change({ underExamination: true });
    expect(adjustmentPeriod(exam, 120000)).toEqual({ kind: "years", years: 2 });
    for (const category of [
      "three_month_window",
      "120_day_window",
      "method_not_before_director",
    ] as const)
      expect(adjustmentPeriod({ ...exam, auditProtectionCategories: [category] }, 120000)).toEqual({
        kind: "years",
        years: 4,
      });
    expect(
      adjustmentPeriod(
        { ...exam, auditProtectionCategories: ["negative_adjustment", "other"] },
        120000,
      ),
    ).toEqual({
      kind: "years",
      years: 2,
    });
  });

  it("takes a de minimis election only for an adjustment less than $50,000", () => {
    const elected = change({ fullAdjustmentElection: "de_minimis" });
    expect(adjustmentPeriod(elected, DE_MINIMIS_LIMIT - 1)).toEqual({ kind: "years", years: 1 });
    expect(adjustmentPeriod(elected, DE_MINIMIS_LIMIT).kind).toBe("open");
    expect(
      missingAnswers({ ...elected, adjustmentComponents: [{ description: "x", amount: 50000 }] }),
    ).toContain("line 28: the $50,000 de minimis election needs an adjustment under $50,000");
  });

  it("takes the whole adjustment in 2025 with an eligible acquisition transaction election", () => {
    const elected = change({ fullAdjustmentElection: "eligible_acquisition" });
    expect(yearOfChangeAmounts(elected)).toEqual({
      kind: "amounts",
      adjustment: 120000,
      priorRemaining: 0,
    });
  });

  it("rounds the first-year part to whole dollars, and adds line 27 in full", () => {
    const odd = change({
      adjustmentComponents: [{ description: "x", amount: 10002 }],
      priorAdjustmentRemaining: 2500,
    });
    expect(yearOfChangeAmounts(odd)).toEqual({
      kind: "amounts",
      adjustment: 2501,
      priorRemaining: 2500,
    });
  });

  it("a part over 4 years is never more than the adjustment, and 4 parts make it within $2", () => {
    for (const amount of [1, 3, 49999, 120001, 987654]) {
      const amounts = yearOfChangeAmounts(
        change({ adjustmentComponents: [{ description: "x", amount }] }),
      );
      if (amounts.kind !== "amounts") throw new Error("open");
      expect(amounts.adjustment).toBeLessThanOrEqual(amount);
      expect(Math.abs(amounts.adjustment * 4 - amount)).toBeLessThanOrEqual(2);
    }
  });
});

describe("Form 3115 missing answers", () => {
  it("a complete change lacks nothing", () => {
    expect(missingAnswers(change())).toEqual([]);
  });

  it("asks lines 6b to 6d after a Yes on 6a, and 8b to 8d after a Yes on 8a", () => {
    expect(missingAnswers(change({ underExamination: true }))).toContain("lines 6b to 6d");
    expect(missingAnswers(change({ beforeAppealsOrCourt: true }))).toContain("lines 8b to 8d");
  });

  it("asks the user fee and the type of change of a non-automatic change", () => {
    const gaps = missingAnswers(change({ automatic: false }));
    expect(gaps).toEqual(expect.arrayContaining(["the type of change", "line 20", "line 24a"]));
  });

  it("asks the gross receipts of 3 years for a change in overall method, 4 for long-term contracts", () => {
    const overallMethod = {
      presentMethod: "cash" as const,
      proposedMethod: "accrual" as const,
      recurringItemException: false,
    };
    expect(missingAnswers(change({ adjustmentComponents: undefined, overallMethod }))).toContain(
      "lines 19a and 19b",
    );
    const contracts = {
      areLongTermContracts: false,
      percentageOfCompletionCostToCost: true,
      simplifiedCostToCost: true,
      manufacturingContracts: false,
      costPlusContracts: false,
      federalContracts: false,
    };
    expect(
      missingAnswers(change({ longTermContracts: contracts, grossReceipts: [1, 2, 3] })),
    ).toContain("lines 19a and 19b");
    expect(
      missingAnswers(change({ longTermContracts: contracts, grossReceipts: [1, 2, 3, 4] })),
    ).toEqual([]);
  });

  it("asks Schedule E of a depreciation change", () => {
    expect(missingAnswers(change({ changeType: "depreciation" }))).toContain("Schedule E");
  });
});
