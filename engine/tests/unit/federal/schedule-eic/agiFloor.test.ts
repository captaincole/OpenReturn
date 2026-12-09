/* agiFloor is a lower bound on Form 1040 line 11b (possible.ts). */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  FEDERAL_RETURN_KEYS,
  makeBusinessFactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeSelfEmployedHealthPlanFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import { agiFloor } from "../../../../src/federal/schedule-eic/possible.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const w2 = { key: makeW2FactKey("acme"), category: "wages", value: { box1: 30000 } };
const business = (grossReceipts: number) => ({
  key: makeBusinessFactKey("consulting"),
  category: "self_employment",
  value: { activity: "Consulting", grossReceipts, sellsGoods: false, materiallyParticipated: true },
});
const floor = (facts: Array<{ key: string; category: string; value: unknown }>) =>
  agiFloor(
    makeResolverInputs({
      facts,
      decisions: [
        { decisionKey: "decisions.scope.filing_status", decision: "single" },
        { decisionKey: "decisions.scope.must_file_8889", decision: false },
      ],
    }),
    false,
  );

describe("agiFloor", () => {
  it("takes the stated adjustments off", () => {
    const alimony = { key: ADJUSTMENT_KEYS.alimonyPaid, category: "other", value: 5000 };
    expect(floor([w2, alimony])).toBe(25000);
  });
  it("counts a profit less the most its half of SE tax can be", () => {
    const value = floor([w2, business(10000)])!;
    expect(value).toBeGreaterThan(39000);
    expect(value).toBeLessThan(40000);
  });
  it("counts taxable pension and IRA distributions, subtracting stated QCDs", () => {
    const pension = {
      key: makeRetirementDistributionFactKey("state-plan", "pension"),
      category: "retirement",
      value: { owner: "taxpayer", box1: 25000, box2a: 25000, box7: "7", box7IraSepSimple: false },
    };
    const ira = {
      key: makeRetirementDistributionFactKey("custodian", "ira"),
      category: "retirement",
      value: { owner: "taxpayer", box1: 15000, box2a: 15000, box7: "7", box7IraSepSimple: true },
    };
    const qcd = { key: FEDERAL_RETURN_KEYS.qcdTaxpayer, category: "retirement", value: 4000 };
    expect(floor([w2, pension, ira])).toBe(70000);
    expect(floor([w2, pension, ira, qcd])).toBe(66000);
  });
  it("keeps the IRA floor at 0 when a code-Y QCD distribution is present", () => {
    const qcdIra = {
      key: makeRetirementDistributionFactKey("custodian", "qcd"),
      category: "retirement",
      value: { owner: "taxpayer", box1: 12000, box2a: 12000, box7: "7Y", box7IraSepSimple: true },
    };
    expect(floor([w2, qcdIra])).toBe(30000);
  });
  it("takes off self-employed health insurance premiums and early withdrawal penalties", () => {
    const healthPlan = {
      key: makeSelfEmployedHealthPlanFactKey("acme-health"),
      category: "health_coverage",
      value: {
        description: "Individual PPO",
        establishedUnder: { kind: "schedule_c", factKey: makeBusinessFactKey("consulting") },
        healthPremiums: 4200,
      },
    };
    const cd = {
      key: makeInterestFactKey("local-bank"),
      category: "investment_income",
      value: { payerName: "Local Bank", box1: 1000, box2: 250 },
    };
    expect(floor([w2, healthPlan, cd])).toBe(30000 + 1000 - 4200 - 250);
  });
});
