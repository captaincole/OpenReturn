/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * Section II (lines 6 to 21). Each case starts from the synthetic colinda
 * scenario (colindaCase.ts) with every interest allowed, so the return as
 * filed is tentative taxable income and Section II prints.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeTrustK1FactKey,
  type BusinessFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import {
  BUSINESS_KEY,
  businessOnly,
  businessWith,
  delana,
  evaluate,
  factRow,
  LINE,
  withAnswers,
} from "./colindaCase.js";

const STANDARD_DEDUCTION = 15_750;
const BANK_INTEREST = 25_000;

describe("8990-F23: Section II reads adjusted taxable income before the floor at zero", () => {
  // Receipts of $10 million and $20 million of business interest income: ATI before the floor is below zero.
  const facts = [
    ...businessOnly.map(businessWith({ grossReceipts: 10_000_000, otherIncome: 20_000_000 })),
    withAnswers({
      priorYearCarryforward: undefined,
      businessInterestIncome: [{ businessKey: BUSINESS_KEY, amount: 20_000_000 }],
    }),
  ];

  it("line 22 is 0, and lines 17 and 21 hold only what is not business income", () => {
    const { value } = evaluate(facts);
    expect(value("form-8990", LINE[22])).toBe(0);
    expect(value("form-8990", LINE[31])).toBe(0);
    // Line 21 is lines 18 and 20 (the business interest income and the floor plan interest).
    expect(value("form-8990", LINE[21])).toBe(20_000_000 + 600_000);
    expect(value("form-8990", LINE[17])).toBeUndefined();
    // No phantom loss moves to line 7: it holds the standard deduction only.
    expect(value("form-8990", LINE[7])).toBe(value("form-1040", "line.12e"));
  });
});

describe("8990-F24: line 7 takes a loss of an activity outside the limit", () => {
  // An excepted Schedule C business (section 163(j)(7)) with a $100,000 loss.
  const BUILDER = makeBusinessFactKey("brazos-builders");
  const builder: BusinessFactValue = {
    owner: "taxpayer",
    activity: "Residential construction",
    code: "236110",
    name: "Brazos Builders",
    accountingMethod: "accrual",
    materiallyParticipated: true,
    startedThisYear: false,
    sellsGoods: false,
    allInvestmentAtRisk: true,
    paymentsRequire1099: false,
    grossReceipts: 100_000,
    expenses: { otherInterest: 50_000, repairs: 150_000 },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  };
  const facts = [
    ...delana.withAnswers({ exceptedBusinessKeys: [BUILDER] }),
    factRow("self_employment", BUILDER, builder),
  ];

  // line-7::b01: "including the taxpayer's loss or deduction from any excepted trades or businesses".
  it("line 7 adds the excepted business's loss and line 17 keeps the bank interest", () => {
    const { value } = evaluate(facts, delana);
    expect(value("form-8990", LINE[7])).toBe(STANDARD_DEDUCTION + 100_000);
    expect(value("form-8990", LINE[17])).toBe(BANK_INTEREST);
  });
});

describe("8990-F22: a K-1 capital loss limited on Form 1040 line 7a", () => {
  // additions-lines-7-through-16::b01: "Do not include amounts that were not taken into account in tentative taxable income on line 6."
  const BRAZOS = makePartnershipK1FactKey("brazos-yard-partners");
  const facts = delana.facts.map((fact) => {
    if (fact.key !== BRAZOS) return fact;
    const k1 = fact.value as PartnershipK1FactValue;
    return { ...fact, value: { ...k1, boxes: [...k1.boxes, { box: "9a", amount: -50_000 }] } };
  });

  it("lines 7 and 12 are a named gap, not the whole loss and the limited loss both", () => {
    const { gap, value } = evaluate(facts, delana);
    expect(value("form-1040", "line.7a")).toBe(-3_000);
    expect(gap("form-8990", LINE[12])).toContain("capital loss");
    expect(gap("form-8990", LINE[7])).toContain("capital loss");
    expect(value("form-8990", LINE[22])).toBeGreaterThan(0);
  });
});

describe("8990-F27: a trust's items stay in tentative taxable income, not on lines 12 and 19", () => {
  // DECISION 8990-1: a beneficiary's ATI holds the trust's business income (cfr-26-2025::sec::s1.163(j)-2::f).
  it("adds the business income to line 22 and the trust's interest to line 17", () => {
    const base = evaluate(delana.facts, delana);
    const trust = factRow("k1", makeTrustK1FactKey("caprock-trust"), {
      form: "1041",
      entityName: "Caprock Family Trust",
      entityEin: "00-0008994",
      isEstate: false,
      boxes: [
        { box: "1", amount: 2_000 },
        { box: "6", amount: 10_000 },
      ],
    });
    const holding = factRow("k1", makeK1HoldingFactKey("caprock-trust"), {
      materiallyParticipated: true,
      section163j: { trustIncomeForInterest: 0 },
    });
    const { value } = evaluate([...delana.facts, trust, holding], delana);
    const before = (line: keyof typeof LINE) =>
      (base.value("form-8990", LINE[line]) as number) ?? 0;
    expect(value("form-8990", LINE[22])).toBe(before(22) + 10_000);
    expect(value("form-8990", LINE[19]) ?? 0).toBe(before(19));
    expect(value("form-8990", LINE[17])).toBe(before(17) + 2_000);
  });
});
