/*
 * FTB 3461 Part II (lines 10 and 11) with California amounts: the business
 * capital net is California's when Schedule D (540) files (law audit
 * 3461-F3), and a California line 5 adjustment next to a nonbusiness
 * property is a gap even when the property's federal amounts are 0
 * (3461-F4). The unit tests give partIIAmounts its reads directly.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_LOSS_LIMIT_KEYS,
  CA_BUSINESS_LOSS_LIMIT_KEYS,
} from "../../../../../src/facts/index.js";
import type { Form461Figures } from "../../../../../src/federal/461/filingInfo.js";
import { partIIAmounts, type Info } from "../../../../../src/state/ca/3461/figures.js";
import { isUnsupportedResult } from "../../../../../src/state/ca/3801/context.js";
import { egeaninScenario as egeanin } from "../../../../scenarios/synthetic/egeanin/index.js";
import { decision, evaluate, L16, LINE, withFact } from "./evaluate.js";

const federal = (figures: Partial<Form461Figures>) =>
  ({
    threshold: 313000,
    businessCapitalGain: 0,
    nonbusinessColumns: [],
    k1Nonbusiness: { income: 0, losses: 0 },
    gaps: {},
    ...figures,
  }) as unknown as Form461Figures;

const infoOf = (figures: Form461Figures, californiaCapital: number | undefined, extra = {}) =>
  ({
    mustFile: {},
    form3461: {
      threshold: 313000,
      federal: figures,
      businessCapitalGain: californiaCapital,
      otherBusinessIncome: null,
      noCapitalDifference: false,
      capitalDifferenceAsked: false,
      carryover: 0,
    },
    ...extra,
  }) as unknown as Info;

describe("line 3's business part is California's (ca-3461-inst-2025::sec::line-10::b01, ::line-11::b01)", () => {
  /*
   * A business capital asset: a $10,000 federal gain and a $25,000 California
   * gain (Schedule D (540)). Line 3 is the California $25,000, all business.
   */
  it("splits California's line 3 with California's business capital net", () => {
    const info = infoOf(federal({ businessCapitalGain: 10000 }), 25000);
    expect(partIIAmounts({}, info, { line3: 25000 })).toEqual({ line10: 0, line11: 0 });
  });

  it("waits for California's business capital net", () => {
    const info = infoOf(federal({ businessCapitalGain: 10000 }), undefined);
    expect(partIIAmounts({}, info, { line3: 25000 })).toBeUndefined();
  });

  it("asks California's business capital net when Schedule D (540) files, and lines 10 to 16 wait", () => {
    const run = evaluate(egeanin, egeanin.facts, [
      decision(egeanin, "decisions.scope.must_file_schedule_d_ca", true),
    ]);
    expect(run.pending).toContain(CA_BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain);
    expect(run.value(LINE("11_nonbusiness_losses_or_deductions"))).toBeUndefined();
    expect(run.value(L16)).toBeUndefined();
    const answered = evaluate(
      egeanin,
      withFact(egeanin.facts, CA_BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain, -5000),
      [decision(egeanin, "decisions.scope.must_file_schedule_d_ca", true)],
    );
    expect(answered.pending).not.toContain(CA_BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain);
  });

  it("does not ask it without Schedule D (540): California's capital amounts are the federal ones", () => {
    const run = evaluate(egeanin);
    expect(run.pending).not.toContain(CA_BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain);
    expect(
      egeanin.facts.some((fact) => fact.key === BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain),
    ).toBe(true);
  });
});

describe("a California line 5 adjustment next to a nonbusiness property (QUESTIONS.md item 8)", () => {
  /*
   * A nonbusiness rental whose federal loss Form 8582 holds back in full: its
   * Schedule E line 21 is 0 and line 22 blank. California allows $10,000 of
   * it (Schedule CA line 5 column B). Lines 10 and 11 cannot take it as 0.
   */
  const form = {
    "schedule-e.0.line.26_total_income_or_loss": -400000,
    "schedule-e.0.line.21_income_or_loss_a": 0,
  };
  const figures = federal({ nonbusinessColumns: [{ column: "a", royalty: false }] });

  it("is a gap even when the property's federal amounts are 0", () => {
    const info = infoOf(figures, 0, {
      rentalDepreciationAdjustment: { subtraction: 10000, addition: 0 },
    });
    const amounts = partIIAmounts(form, info, {});
    expect(isUnsupportedResult(amounts)).toBe(true);
  });

  it("is no gap without a California adjustment", () => {
    expect(partIIAmounts(form, infoOf(figures, 0), {})).toEqual({ line10: 0, line11: 0 });
  });
});
