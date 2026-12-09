/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * adjusted taxable income (line 22). Each case starts from the synthetic
 * colinda scenario (colindaCase.ts): a leasing business with $3,450,000 of
 * tentative profit and no wages.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeFarmFactKey,
  type BusinessFactValue,
  type FarmFactValue,
} from "../../../../src/facts/index.js";
import { tentativeSelfEmploymentDeduction } from "../../../../src/federal/8990/ati.js";
import { baseFacts, evaluate, factRow, LINE, withAnswers, withoutAnswers } from "./colindaCase.js";

const TENTATIVE_PROFIT = 3_450_000;
const baseLine22 = () => evaluate(baseFacts).value("form-8990", LINE[22]) as number;

describe("8990-F11: an excepted Schedule C business (section 163(j)(7))", () => {
  const BUILDER = makeBusinessFactKey("caprock-builders");
  const builder: BusinessFactValue = {
    owner: "taxpayer",
    activity: "Residential construction",
    code: "236110",
    name: "Caprock Builders",
    accountingMethod: "accrual",
    materiallyParticipated: true,
    startedThisYear: false,
    sellsGoods: false,
    allInvestmentAtRisk: true,
    grossReceipts: 1_000_000,
    expenses: { otherInterest: 200_000 },
  };
  const facts = [
    ...withoutAnswers,
    factRow("self_employment", BUILDER, builder),
    withAnswers({ exceptedBusinessKeys: [BUILDER] }),
  ];

  // who-must-file::b16: "Interest expense that is allocable to an excepted trade or business is not treated as business interest expense."
  it("leaves its interest off line 1 and its income out of line 22", () => {
    const { value } = evaluate(facts);
    expect(value("form-8990", LINE[1])).toBe(6_000_000 - 600_000);
    const line22 = value("form-8990", LINE[22]) as number;
    expect(line22).toBeGreaterThanOrEqual(baseLine22());
    expect(line22).toBeLessThan(baseLine22() + 100_000);
  });
});

describe("8990-F18: the self-employment tax deduction of an excepted farm is not in line 22", () => {
  const farm: FarmFactValue = {
    owner: "taxpayer",
    activity: "Cattle",
    code: "112111",
    accountingMethod: "cash",
    materiallyParticipated: true,
    paymentsRequire1099: false,
    productSales: 50_000,
    expenses: { repairs: 150_000 },
    newDepreciableProperty: false,
    allInvestmentAtRisk: true,
  };
  const facts = [
    ...withoutAnswers,
    factRow("self_employment", makeFarmFactKey("caprock-cattle"), farm),
    withAnswers({ rentalsAndFarmsOutsideLimit: true }),
  ];

  it("figures the deduction on Schedule SE's line 3 with the farm's loss in it", () => {
    const { value } = evaluate(facts);
    const lowered =
      tentativeSelfEmploymentDeduction(TENTATIVE_PROFIT, 0) -
      tentativeSelfEmploymentDeduction(TENTATIVE_PROFIT - 100_000, 0);
    expect(value("form-8990", LINE[22])).toBe(baseLine22() + lowered);
  });
});
