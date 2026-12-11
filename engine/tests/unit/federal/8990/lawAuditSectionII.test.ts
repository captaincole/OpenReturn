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
import { passThroughInTti } from "../../../../src/federal/8990/passThroughInTti.js";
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

describe("8990-F22: a K-1 loss that another limit cuts before line 6", () => {
  // additions-lines-7-through-16::b01: "Do not include amounts that were not taken into account in tentative taxable income on line 6."
  const BRAZOS = makePartnershipK1FactKey("brazos-yard-partners");
  const withBox = (box: string, amount: number) =>
    delana.facts.map((fact) => {
      if (fact.key !== BRAZOS) return fact;
      const k1 = fact.value as PartnershipK1FactValue;
      return { ...fact, value: { ...k1, boxes: [...k1.boxes, { box, amount }] } };
    });
  const base = evaluate(delana.facts, delana);
  const before = (line: keyof typeof LINE) => (base.value("form-8990", LINE[line]) as number) ?? 0;

  // DECISION 8990-2: line 7a deducts $3,000 of the $50,000, all of it the K-1's here (no sales of the taxpayer's own).
  it("line 12 takes the $3,000 line 7a deducts, and line 7 no capital loss", () => {
    const { value } = evaluate(withBox("9a", -50_000), delana);
    expect(value("form-1040", "line.7a")).toBe(-3_000);
    expect(value("form-8990", LINE[12])).toBe(before(12) + 3_000);
    expect(value("form-8990", LINE[7])).toBe(before(7));
    expect(value("form-8990", LINE[17])).toBe(BANK_INTEREST);
    expect(value("form-8990", LINE[22])).toBe(before(22));
  });

  it("splits a $3,000 net capital loss by the losses: the K-1's and the taxpayer's own (8990-2)", () => {
    const k1 = { incomeItems: 0, lossItems: 50_000, capitalLossItems: 50_000, capitalGainItems: 0 };
    const read = (own: number) => ({
      "form-1040.line.7a": -3_000,
      "schedule-d.1.line.16_combined_gain_loss": own - 50_000,
    });
    // Own net loss of $30,000: $3,000 taken of $80,000 of losses, $1,875 the K-1's.
    expect(passThroughInTti(read(-30_000), k1, 0)).toEqual({
      line12: 1_875,
      ownCapitalLoss: 1_125,
    });
    // Own net gain of $20,000: it and the $3,000 take $23,000 of the K-1's loss.
    expect(passThroughInTti(read(20_000), k1, 0)).toEqual({ line12: 23_000, ownCapitalLoss: 0 });
  });

  // irs-461-inst-2025::sec::who-must-file::b02: with no other business loss, the excess business loss is the K-1's.
  it("takes the excess business loss off a K-1 loss that is the only business loss", () => {
    const k1 = { incomeItems: 0, lossItems: 500_000, capitalLossItems: 0 };
    const read = { "schedule-1.0.line.8p": 187_000 };
    expect(passThroughInTti(read, k1, 0)).toEqual({ line12: 313_000, ownCapitalLoss: 0 });
    // Next to a $50,000 loss of an excepted business on line 7, no text splits it.
    expect(passThroughInTti(read, k1, 50_000)).toContain("excess business loss");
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
