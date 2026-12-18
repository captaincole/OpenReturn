/*
 * Sources: ca-3805p-inst-2025::sec::b-who-must-file (the box 7 codes),
 * ca-3526-inst-2025::sec::b-who-must-file (the exception), and
 * ca-540-sched-p-inst-2025::sec::b-who-must-file (when to complete Schedule P).
 */

import { describe, expect, it } from "vitest";
import {
  AMT_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  INVESTMENT_INTEREST_KEYS,
  makeDividendFactKey,
  makeEarlyDistributionExceptionKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeTradeFactKey,
  makeTraditionalIraFactKey,
} from "../../../../src/facts/index.js";
import { sum } from "../../../../src/money.js";
import { filesByItsLinesKey, makeResolverInputs } from "../../../../src/resolverInputs.js";
import { resolve3526Info } from "../../../../src/state/ca/3526/resolveInfo.js";
import { resolve3805pInfo } from "../../../../src/state/ca/3805p/resolveInfo.js";
import { resolveScheduleCaInfo } from "../../../../src/state/ca/schedule-ca/resolveInfo.js";
import { resolveSchedulePInfo } from "../../../../src/state/ca/schedule-p/resolveInfo.js";

type Fact = { key: string; category: string; value: unknown };
type Decision = { decisionKey: string; decision: unknown };

const distribution = (box7: string, box2a: number): Fact => ({
  key: makeRetirementDistributionFactKey("plan", `code-${box7}`),
  category: "retirement",
  value: { payerName: "Plan", box1: box2a, box2a, box7, box7IraSepSimple: false },
});

const CA_RETURN: Decision[] = [{ decisionKey: "decisions.scope.must_file_ca_540", decision: true }];

/* FTB 3805P line 1 before rounding: the rows' amounts, or undefined while it waits or is a gap. */
const inIncome = (info: ReturnType<typeof resolve3805pInfo>) => {
  const part = info.earlyDistributionPart;
  return part?.status === "rows" ? sum(...part.rows.map((row) => row.amountInIncome)) : undefined;
};

describe("resolve3805pInfo", () => {
  it("files for a code 1 distribution and sums the taxable amounts", () => {
    const info = resolve3805pInfo(
      makeResolverInputs({
        facts: [distribution("1", 11207), distribution("7", 5000)],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3805p"]?.value).toBe(true);
    expect(inIncome(info)).toBe(11207);
  });

  it("takes an indirect rollover off an early IRA distribution, and files no form when all was rolled over", () => {
    const ira: Fact = {
      key: makeRetirementDistributionFactKey("broker", "code-1-ira"),
      category: "retirement",
      value: { payerName: "Broker", box1: 10000, box2a: 10000, box7: "1", box7IraSepSimple: true },
    };
    const rolledOver = (amount: number): Fact => ({
      key: makeTraditionalIraFactKey("taxpayer"),
      category: "retirement",
      value: { rolledOver: amount },
    });
    const all = resolve3805pInfo(
      makeResolverInputs({ facts: [ira, rolledOver(10000)], decisions: CA_RETURN }),
    );
    expect(all.mustFile?.["form-3805p"]?.value).toBe(false);
    expect(inIncome(all)).toBe(0);
    const part = resolve3805pInfo(
      makeResolverInputs({ facts: [ira, rolledOver(6000)], decisions: CA_RETURN }),
    );
    expect(part.mustFile?.["form-3805p"]?.value).toBe(true);
    expect(inIncome(part)).toBe(4000);
  });

  it("files for an undetermined taxable amount but leaves line 1 unknown, like the 1040", () => {
    const undetermined: Fact = {
      key: makeRetirementDistributionFactKey("plan", "code-1-nd"),
      category: "retirement",
      value: {
        payerName: "Plan",
        box1: 15000,
        box2b: { taxableAmountNotDetermined: true },
        box7: "1",
        box7IraSepSimple: false,
      },
    };
    const info = resolve3805pInfo(
      makeResolverInputs({ facts: [undetermined], decisions: CA_RETURN }),
    );
    expect(info.mustFile?.["form-3805p"]?.value).toBe(true);
    expect(inIncome(info)).toBeUndefined();
  });

  it("leaves the amounts unknown when both spouses took an early distribution (two forms)", () => {
    const spouse: Fact = {
      key: makeRetirementDistributionFactKey("plan", "code-1-sp"),
      category: "retirement",
      value: {
        payerName: "Plan",
        owner: "spouse",
        box1: 2000,
        box2a: 2000,
        box7: "1",
        box7IraSepSimple: false,
      },
    };
    const info = resolve3805pInfo(
      makeResolverInputs({ facts: [distribution("1", 11207), spouse], decisions: CA_RETURN }),
    );
    expect(info.mustFile?.["form-3805p"]?.value).toBe(true);
    expect(inIncome(info)).toBeUndefined();
    expect(info.earlyDistributionOwner).toBeUndefined();
  });

  it("does not file when every early distribution carries an exception code (2, 3, 4) or is not early", () => {
    const info = resolve3805pInfo(
      makeResolverInputs({
        facts: [distribution("2", 11207), distribution("7", 5000), distribution("G", 9000)],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3805p"]?.value).toBe(false);
  });

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b03: 07 "applies only to IRAs".
  it("asks again for an exception that does not fit the plan, and line 2 waits", () => {
    const key = makeEarlyDistributionExceptionKey("plan", "code-1");
    const info = resolve3805pInfo(
      makeResolverInputs({
        facts: [
          distribution("1", 8000),
          { key, category: "retirement", value: { number: "07", amount: 500 } },
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.earlyDistributionPart).toMatchObject({
      status: "rows",
      invalidExceptionKeys: [key],
    });
    expect(info.missingInputs?.["form-3805p"]).toEqual([key]);
  });

  it("an exception on a distribution with an undetermined taxable amount is an engine gap", () => {
    const info = resolve3805pInfo(
      makeResolverInputs({
        facts: [
          {
            key: makeRetirementDistributionFactKey("plan", "code-1"),
            category: "retirement",
            value: {
              payerName: "Plan",
              box1: 8000,
              box2b: { taxableAmountNotDetermined: true },
              box7: "1",
              box7IraSepSimple: false,
            },
          },
          {
            key: makeEarlyDistributionExceptionKey("plan", "code-1"),
            category: "retirement",
            value: { number: "05", amount: 500 },
          },
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.earlyDistributionPart?.status).toBe("gap");
  });

  it("does not file on a return with no California Form 540", () => {
    const info = resolve3805pInfo(
      makeResolverInputs({ facts: [distribution("1", 11207)], decisions: [] }),
    );
    expect(info.mustFile?.["form-3805p"]?.value).toBe(false);
  });
});

const interest: Fact = {
  key: makeInterestFactKey("bank"),
  category: "investment_income",
  value: { payerName: "Bank", box1: 5000 },
};
const answer = (key: string, value: number): Fact => ({
  key,
  category: "investment_income",
  value,
});

describe("resolve3526Info", () => {
  it("skips the form when the only investment income is interest and the expense is covered", () => {
    const info = resolve3526Info(
      makeResolverInputs({
        facts: [
          interest,
          answer(INVESTMENT_INTEREST_KEYS.expensePaid, 800),
          answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.caDisallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3526"]?.value).toBe(false);
  });

  it("completes the form when the exception holds but federal Form 4952 limits the deduction", () => {
    /* Federal: 1,000 + 6,000 − 6,000 qualified = 1,000 < 4,000, so Form 4952 files; California counts all 7,000. */
    const smallInterest: Fact = {
      key: makeInterestFactKey("bank"),
      category: "investment_income",
      value: { payerName: "Bank", box1: 1000 },
    };
    const qualified: Fact = {
      key: makeDividendFactKey("fund"),
      category: "investment_income",
      value: { payerName: "Fund", box1a: 6000, box1b: 6000 },
    };
    const info = resolve3526Info(
      makeResolverInputs({
        facts: [
          smallInterest,
          qualified,
          answer(INVESTMENT_INTEREST_KEYS.expensePaid, 4000),
          answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.caDisallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3526"]?.value).toBe(true);
    expect(info.caGrossInvestmentIncome).toBe(7000);
  });

  it("completes the form with no California expense when federal Form 4952 files (its deduction is subtracted)", () => {
    const info = resolve3526Info(
      makeResolverInputs({
        facts: [
          interest,
          answer(INVESTMENT_INTEREST_KEYS.expensePaid, 0),
          answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 500),
          answer(INVESTMENT_INTEREST_KEYS.caDisallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3526"]?.value).toBe(true);
  });

  it("files and asks while California's own carryover is unanswered", () => {
    const info = resolve3526Info(
      makeResolverInputs({
        facts: [
          interest,
          answer(INVESTMENT_INTEREST_KEYS.expensePaid, 800),
          answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3526"]?.value).toBe(true);
    expect(info.missingInputs?.["form-3526"]).toEqual([
      INVESTMENT_INTEREST_KEYS.caDisallowedCarryover,
    ]);
  });

  it("files when a sale of investment property breaks the exception", () => {
    const sale: Fact = {
      key: makeTradeFactKey("broker", "t1"),
      category: "investment_income",
      value: { tradeId: "t1", description: "stock", proceeds: 100, costBasis: 50 },
    };
    const info = resolve3526Info(
      makeResolverInputs({
        facts: [
          interest,
          sale,
          answer(INVESTMENT_INTEREST_KEYS.expensePaid, 800),
          answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.caDisallowedCarryover, 0),
          answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
        ],
        decisions: CA_RETURN,
      }),
    );
    expect(info.mustFile?.["form-3526"]?.value).toBe(true);
  });
});

const files540: Decision = { decisionKey: "decisions.scope.must_file_ca_540", decision: true };

describe("resolveScheduleCaInfo", () => {
  const itemizes: Decision = { decisionKey: "decisions.itemize_vs_standard", decision: "itemized" };

  it("asks a California itemizer for the investment fees once", () => {
    const info = resolveScheduleCaInfo(
      makeResolverInputs({ facts: [], decisions: [files540, itemizes] }),
    );
    expect(info.missingInputs?.["schedule-ca"]).toEqual([CA_MISC_DEDUCTION_KEYS.investmentFees]);
    const answered = resolveScheduleCaInfo(
      makeResolverInputs({
        facts: [{ key: CA_MISC_DEDUCTION_KEYS.investmentFees, category: "other", value: 1200 }],
        decisions: [files540, itemizes],
      }),
    );
    expect(answered.missingInputs?.["schedule-ca"]).toEqual([]);
    expect(answered.caInvestmentFees).toBe(1200);
  });

  it("does not ask a standard-deduction filer or a non-California filer", () => {
    const standard = resolveScheduleCaInfo(
      makeResolverInputs({ facts: [], decisions: [files540] }),
    );
    expect(standard.missingInputs?.["schedule-ca"]).toEqual([]);
    const other = resolveScheduleCaInfo(makeResolverInputs({ facts: [], decisions: [itemizes] }));
    expect(other.missingInputs?.["schedule-ca"]).toEqual([]);
  });
});

describe("resolveSchedulePInfo", () => {
  /*
   * An incentive stock option spread is Part I line 10: the schedule files when
   * its lines say so (whoFilesByLines.ts), not from the fact alone.
   */
  it("holds an incentive stock option spread for line 10, and files only when its lines say so", () => {
    const facts = [{ key: AMT_KEYS.isoExerciseSpread, category: "other", value: 275000 }];
    const info = resolveSchedulePInfo(makeResolverInputs({ facts, decisions: [files540] }));
    expect(info.mustFile?.["schedule-p"]?.value).toBe(false);
    expect(info.isoExerciseSpread).toBe(275000);
    const byLines = resolveSchedulePInfo(
      makeResolverInputs({
        facts,
        decisions: [files540, { decisionKey: filesByItsLinesKey("schedule-p"), decision: true }],
      }),
    );
    expect(byLines.mustFile?.["schedule-p"]?.value).toBe(true);
  });

  it("asks for last year's AMT carryover only when there is a regular California carryover", () => {
    const withCarryover = resolveSchedulePInfo(
      makeResolverInputs({
        facts: [
          { key: AMT_KEYS.isoExerciseSpread, category: "other", value: 9000 },
          {
            key: INVESTMENT_INTEREST_KEYS.caDisallowedCarryover,
            category: "investment_income",
            value: 650,
          },
        ],
        decisions: [files540],
      }),
    );
    expect(withCarryover.missingInputs?.["schedule-p"]).toEqual([
      INVESTMENT_INTEREST_KEYS.caAmtDisallowedCarryover,
    ]);
    const without = resolveSchedulePInfo(
      makeResolverInputs({
        facts: [{ key: AMT_KEYS.isoExerciseSpread, category: "other", value: 9000 }],
        decisions: [files540],
      }),
    );
    expect(without.missingInputs?.["schedule-p"]).toEqual([]);
  });

  it("does not file for itemizing alone (no AMT, no credit), nor for a standard-deduction filer", () => {
    const itemizer = resolveSchedulePInfo(
      makeResolverInputs({
        facts: [],
        decisions: [
          files540,
          { decisionKey: "decisions.itemize_vs_standard", decision: "itemized" },
        ],
      }),
    );
    expect(itemizer.mustFile?.["schedule-p"]?.value).toBe(false);
    const plain = resolveSchedulePInfo(makeResolverInputs({ facts: [], decisions: [files540] }));
    expect(plain.mustFile?.["schedule-p"]?.value).toBe(false);
  });
});
