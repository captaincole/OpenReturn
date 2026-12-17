/*
 * Source: irs-8960-inst-2025::sec::who-must-file::b01 (MAGI over the threshold, with investment income),
 * and ::line-13-modified-adjusted-gross-income-magi::b01 (MAGI is AGI).
 */

import { describe, expect, it } from "vitest";
import {
  GAMBLING_KEYS,
  makeCanceledDebtFactKey,
  makeForm1099CFactKey,
  makeGovernmentPaymentsFactKey,
  makeInterestFactKey,
  makeRentalFactKey,
  makeW2FactKey,
  OTHER_INCOME_KEYS,
  RENTAL_KEYS,
  STATE_REFUND_KEYS,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import { magiUpperBound } from "../../../../src/federal/8960/mustFile.js";
import { resolve8960Info } from "../../../../src/federal/8960/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const w2: Fact = {
  key: makeW2FactKey("acme"),
  category: "wages",
  value: { employerName: "Acme", employerEin: "00-0000001", box1: 190000, box2: 0 },
};
const interest: Fact = {
  key: makeInterestFactKey("bank"),
  category: "investment_income",
  value: { payerName: "Bank", box1: 500 },
};
const winnings: Fact = { key: GAMBLING_KEYS.winningsNotOnW2G, category: "other", value: 20000 };
const unemployment: Fact = {
  key: makeGovernmentPaymentsFactKey("tin-00-0000002", "unemployment-1500000"),
  category: "other",
  value: { payerName: "State EDD", box1: 15000 },
};

/* "Single or Head of household is $200,000" (irs-8960-inst-2025::sec::application-to-individuals::b01). */
const SINGLE_THRESHOLD = 200000;

const bound = (facts: Fact[]) =>
  magiUpperBound(makeResolverInputs({ facts, decisions: [] }), false);

describe("Form 8960 MAGI upper bound", () => {
  it("adds wages and interest", () => {
    expect(bound([w2, interest])).toBe(190500);
  });

  it("adds gambling winnings reported without a W-2G (Schedule 1 line 8b)", () => {
    expect(bound([w2, interest, winnings])).toBe(210500);
  });

  it("adds 1099-G unemployment compensation (Schedule 1 line 7), which takes the bound over the threshold", () => {
    expect(bound([w2, interest])).toBeLessThan(SINGLE_THRESHOLD);
    expect(bound([w2, interest, unemployment])).toBe(205500);
    expect(bound([w2, interest, unemployment])).toBeGreaterThan(SINGLE_THRESHOLD);
  });
});

/*
 * A Schedule E Part I property: rents and royalties are net investment income
 * (cfr-26-2025::sec::s1.1411-4::a, (a)(1)(i)) unless the ordinary course of a
 * section 162 trade or business takes them out on line 4b
 * (irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b01).
 * A rental is passive whether or not the owner materially participates
 * (irs-8960-inst-2025::sec::passive-activity::b01).
 */
const rentalKey = makeRentalFactKey("duplex");
const duplex: RentalFactValue = {
  owner: "taxpayer",
  propertyType: "multi_family",
  address: { street: "1 Elm St", city: "Tampa", state: "FL", zip: "33601" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 60000,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
};
const rental = (value: Partial<RentalFactValue> = {}): Fact => ({
  key: rentalKey,
  category: "rental",
  value: { ...duplex, ...value },
});
const professional = (answer: boolean): Fact => ({
  key: RENTAL_KEYS.realEstateProfessional,
  category: "rental",
  value: answer,
});
const wages = (box1: number): Fact => ({ ...w2, value: { ...(w2.value as object), box1 } });

const files8960 = (facts: Fact[]) =>
  resolve8960Info(
    makeResolverInputs({
      facts,
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    }),
  ).mustFile?.["form-8960"]?.value;

describe("Form 8960 files for rental or royalty income alone (8960-F1)", () => {
  it("files for a W-2 of $300,000 and a rental with $50,000 of net rent, and no other investment income", () => {
    expect(files8960([wages(300000), rental({ expenses: { repairs: 10000 } })])).toBe(true);
  });

  it("files for a royalty alone", () => {
    const royalty = rental({
      propertyType: "royalties",
      royaltyActivity: "passive",
      rentsReceived: undefined,
      royaltiesReceived: 40000,
    });
    expect(files8960([wages(300000), royalty])).toBe(true);
  });

  it("files for a rental a real estate professional materially participated in, while its trade-or-business answer is open", () => {
    const nonpassive = rental({ materiallyParticipated: true });
    expect(files8960([wages(300000), nonpassive, professional(true)])).toBe(true);
  });

  it("does not file for a nonpassive rental that is a section 162 trade or business (line 4b takes it out)", () => {
    const business = rental({ materiallyParticipated: true, tradeOrBusiness: true });
    expect(files8960([wages(300000), business, professional(true)])).toBe(false);
  });

  it("does not file for a self-rental's net income, which is not net investment income", () => {
    const selfRental = rental({ propertyType: "self_rental" });
    expect(files8960([wages(300000), selfRental, professional(false)])).toBe(false);
  });
});

describe("Form 8960 MAGI upper bound counts the rest of total income (8960-F2)", () => {
  it("adds a rental's net income (Schedule 1 line 5): $190,000 + $1,000 + $50,000", () => {
    expect(
      bound([
        w2,
        { ...interest, value: { payerName: "Bank", box1: 1000 } },
        rental({ expenses: { repairs: 10000 } }),
      ]),
    ).toBe(241000);
  });

  it("files Form 8960 for that taxpayer: MAGI $241,000 is over $200,000", () => {
    const facts = [
      w2,
      { ...interest, value: { payerName: "Bank", box1: 1000 } },
      rental({ expenses: { repairs: 10000 } }),
    ];
    expect(files8960(facts)).toBe(true);
  });

  it("adds a royalty's income, and a rental's gross rents while its expenses wait", () => {
    const royalty = rental({
      propertyType: "royalties",
      royaltyActivity: "passive",
      rentsReceived: undefined,
      royaltiesReceived: 7000,
    });
    expect(bound([w2, royalty])).toBe(197000);
    // Personal-use days unstated: line 21 waits, so the rents count whole.
    expect(bound([w2, rental({ personalUseDays: undefined, expenses: { repairs: 10000 } })])).toBe(
      250000,
    );
  });

  it("counts a rental's loss as 0", () => {
    expect(bound([w2, rental({ rentsReceived: 5000, expenses: { repairs: 9000 } })])).toBe(190000);
  });

  it("adds alimony received under an agreement made before 2019 (line 2a), not under a later one", () => {
    const alimony: Fact = {
      key: OTHER_INCOME_KEYS.alimonyReceived,
      category: "other",
      value: 24000,
    };
    const date = (value: string): Fact => ({
      key: OTHER_INCOME_KEYS.alimonyReceivedAgreementDate,
      category: "other",
      value,
    });
    expect(bound([w2, alimony, date("2015-06-01")])).toBe(214000);
    expect(bound([w2, alimony])).toBe(214000);
    expect(bound([w2, alimony, date("2019-06-01")])).toBe(190000);
  });

  it("adds jury duty pay, prizes, stock options and the line 8z items (lines 8h, 8i, 8k, 8z)", () => {
    const stated = (key: string, value: unknown): Fact => ({ key, category: "other", value });
    const facts = [
      w2,
      stated(OTHER_INCOME_KEYS.juryDutyPay, 500),
      stated(OTHER_INCOME_KEYS.prizesAndAwards, 4000),
      stated(OTHER_INCOME_KEYS.stockOptions, 30000),
      stated(OTHER_INCOME_KEYS.otherItems, [{ description: "Finder's fee", amount: 2500 }]),
    ];
    expect(bound(facts)).toBe(227000);
  });

  it("adds the other stated Schedule 1 income (lines 8g, 8j, 8l, 8m, 8q, 8r, 8t, 8u, 8v)", () => {
    const stated = (key: string, value: number): Fact => ({ key, category: "other", value });
    const facts = [
      w2,
      stated(OTHER_INCOME_KEYS.alaskaPermanentFundDividends, 1000),
      stated(OTHER_INCOME_KEYS.hobbyIncome, 1000),
      stated(OTHER_INCOME_KEYS.personalPropertyRental, 1000),
      stated(OTHER_INCOME_KEYS.olympicMedalsAndPrizes, 1000),
      stated(OTHER_INCOME_KEYS.ableTaxableDistributions, 1000),
      stated(OTHER_INCOME_KEYS.scholarshipsNotOnW2, 1000),
      stated(OTHER_INCOME_KEYS.nonqualifiedPensionNotOnW2, 1000),
      stated(OTHER_INCOME_KEYS.inmateWagesNotOnW2, 1000),
      stated(OTHER_INCOME_KEYS.digitalAssetIncome, 1000),
    ];
    expect(bound(facts)).toBe(199000);
  });

  it("adds canceled debt (line 8c): each Form 1099-C box 2, and a debt with no form at its amount", () => {
    const form1099C: Fact = {
      key: makeForm1099CFactKey("card-bank", "2025"),
      category: "other",
      value: { creditorName: "Card Bank", box2: 12000 },
    };
    const noForm: Fact = {
      key: makeCanceledDebtFactKey("family-loan"),
      category: "other",
      value: { kind: "personal", amount: 3000, title11Case: false, insolventBefore: false },
    };
    expect(bound([w2, form1099C, noForm])).toBe(205000);
  });

  it("adds a state income tax refund in Form 1099-G box 2 while its taxable part is not figured (line 1)", () => {
    const refund: Fact = {
      key: makeGovernmentPaymentsFactKey("state", "refund-2025"),
      category: "other",
      value: { payerName: "State", box2: 6000 },
    };
    expect(bound([w2, refund])).toBe(196000);
    const notDeducted: Fact = {
      key: STATE_REFUND_KEYS.deductedIncomeTaxes2024,
      category: "other",
      value: false,
    };
    expect(bound([w2, refund, notDeducted])).toBe(190000);
  });
});
