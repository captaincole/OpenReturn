/*
 * Form 7206 on a joint return when a spouse has a business or farm: line 5
 * sums the plan owner's own net profits and line 7 reads the plan owner's own
 * Schedule SE line 13 (26 U.S.C. 162(l)(2)(A); schedule-se/copies.ts).
 * The base is darlin: a joint return, the taxpayer's ranch at a loss, and the
 * spouse's W-2 ($86,000 of social security wages).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeSelfEmployedHealthPlanFactKey,
  type BusinessFactValue,
  type SelfEmployedHealthPlanFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { darlinScenario as base } from "../../../scenarios/synthetic/darlin/index.js";

const template = base.facts[0]!;

const business = (
  owner: "taxpayer" | "spouse",
  slug: string,
  receipts: number,
  supplies: number,
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  category: "self_employment",
  key: makeBusinessFactKey(slug),
  value: {
    owner,
    activity: "Design consulting",
    code: "541370",
    name: slug,
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: { supplies },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue,
});

const healthPlan = (slug: string, businessKey: string, healthPremiums: number): TaxFactRow => ({
  ...template,
  id: `f-plan-${slug}`,
  category: "health_coverage",
  key: makeSelfEmployedHealthPlanFactKey(slug),
  value: {
    description: `${slug} PPO`,
    establishedUnder: { kind: "schedule_c", factKey: businessKey },
    healthPremiums,
    throughMarketplace: false,
  } satisfies SelfEmployedHealthPlanFactValue,
});

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-7206-spouse", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { result, value, files };
}

describe("Form 7206 with a spouse's business on a joint return", () => {
  /*
   * Spouse has $50,000 Schedule C profit alongside taxpayer's ranch loss:
   * spouse's Schedule SE line 13 is $3,533 (46,175 * 15.3% = 7,065; half = 3,533).
   */
  it("computes the spouse's Form 7206 using the spouse's own Schedule SE line 13", () => {
    const spouseBiz = makeBusinessFactKey("spouse-studio");
    const run = evaluate([
      business("spouse", "spouse-studio", 60_000, 10_000),
      healthPlan("spouse-ppo", spouseBiz, 4_200),
    ]);
    expect(run.files("form-7206")).toBe(true);
    expect(run.value("form-7206", "0.line.4_business_net_profit")).toBe(50_000);
    expect(run.value("form-7206", "0.line.5_total_net_profits")).toBe(50_000);
    expect(run.value("form-7206", "0.line.7_allocated_se_tax_deduction")).toBe(3_533);
    expect(run.value("form-7206", "0.line.13_earned_income_limit")).toBe(46_467);
    expect(run.value("form-7206", "0.line.14_se_health_insurance_deduction")).toBe(4_200);
    expect(run.value("schedule-1", "1.line.17")).toBe(4_200);
  });

  /*
   * Both spouses have profitable Schedule C businesses and separate health plans.
   * Taxpayer's plan (copy 0) uses taxpayer's own line 5 ($80,000) and taxpayer's own
   * Schedule SE line 13; spouse's plan (copy 1) uses spouse's own line 5 ($50,000) and
   * spouse's own Schedule SE line 13 ($3,533), and Schedule 1 line 17 sums both.
   */
  it("splits line 5 and line 7 by plan owner when both spouses have businesses and plans", () => {
    const tpBiz = makeBusinessFactKey("tp-shop");
    const spBiz = makeBusinessFactKey("sp-studio");
    const run = evaluate([
      business("taxpayer", "tp-shop", 80_000, 0),
      business("spouse", "sp-studio", 60_000, 10_000),
      // Taxpayer premiums exceed earned income limit so line 7 directly caps line 14.
      healthPlan("tp-ppo", tpBiz, 90_000),
      // Spouse premiums also exceed spouse's limit ($50,000 - $3,533 = $46,467).
      healthPlan("sp-ppo", spBiz, 60_000),
    ]);
    const tpSe13 = run.value("schedule-se", "0.line.13") as number;
    const tpLimit = 80_000 - tpSe13;
    const spLimit = 50_000 - 3_533;
    expect(run.files("form-7206")).toBe(true);
    expect(run.value("form-7206", "0.line.4_business_net_profit")).toBe(80_000);
    expect(run.value("form-7206", "0.line.5_total_net_profits")).toBe(80_000);
    expect(run.value("form-7206", "0.line.7_allocated_se_tax_deduction")).toBe(tpSe13);
    expect(run.value("form-7206", "0.line.14_se_health_insurance_deduction")).toBe(tpLimit);
    expect(run.value("schedule-1", "1.line.17")).toBe(tpLimit + spLimit);
  });

  /*
   * Only taxpayer owes SE tax (spouse's profit is $300, under the $434 Schedule SE
   * threshold). Spouse's plan gets $0 on line 7 rather than taxpayer's SE tax deduction.
   */
  it("uses $0 for line 7 when the plan owner does not file Schedule SE", () => {
    const spBiz = makeBusinessFactKey("sp-small");
    const run = evaluate([
      business("taxpayer", "tp-shop", 80_000, 0),
      business("spouse", "sp-small", 300, 0),
      healthPlan("sp-ppo", spBiz, 500),
    ]);
    expect(run.files("schedule-se")).toBe(true);
    expect(run.files("form-7206")).toBe(true);
    expect(run.value("form-7206", "0.line.4_business_net_profit")).toBe(300);
    expect(run.value("form-7206", "0.line.5_total_net_profits")).toBe(300);
    expect(run.value("form-7206", "0.line.7_allocated_se_tax_deduction")).toBe(0);
    expect(run.value("form-7206", "0.line.14_se_health_insurance_deduction")).toBe(300);
    expect(run.value("schedule-1", "1.line.17")).toBe(300);
  });
});
