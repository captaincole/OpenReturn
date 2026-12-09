/*
 * Form 926 pure rules: who reports, the gain on a Section B row, the
 * categories and their extra rows, the totals and the Section C questions.
 * The instructions publish no example with numbers; each test quotes the
 * text it checks.
 */

import { describe, expect, it } from "vitest";
import type { ForeignCorporationTransferAnswers } from "../../../../src/facts/index.js";
import {
  CASH_OWNERSHIP_PERCENT,
  CASH_TWELVE_MONTH_LIMIT,
  SEE_SUPPLEMENTAL,
  STOCK_EXCEPTION_PERCENT,
  TWENTY_YEARS,
  anyIndefinite,
  anyOverTwentyYears,
  categoryOf,
  gainOf,
  isSpecifiedNotControlled,
  layoutOf,
  sectionBOf,
  sectionBTotals,
  sectionCOf,
  sectionCTotals,
  type Intangible,
  type Property,
} from "../../../../src/federal/926/lines.js";
import {
  cashIsReportable,
  isReportable,
  stockIsExcepted,
} from "../../../../src/federal/926/reportable.js";
import { sum } from "../../../../src/money.js";

const DATE = "2025-06-02";

const property = (over: Partial<Property> = {}): Property => ({
  kind: "other",
  transferDate: DATE,
  description: "Machine",
  fairMarketValue: 50000,
  basis: 20000,
  ...over,
});

const stock = (over: Partial<Property> = {}) =>
  property({ kind: "stock_or_securities", description: "Shares", gainRecognized: 0, ...over });

const intangible = (over: Partial<Intangible> = {}): Intangible => ({
  transferDate: DATE,
  description: "Patent",
  usefulLifeYears: 10,
  armsLengthPrice: 100000,
  basis: 5000,
  incomeInclusion: 4000,
  armsLengthPriceExplanation: "comparable licenses",
  incomeInclusionExplanation: "royalty rate",
  ...over,
});

const answers = (over: Partial<ForeignCorporationTransferAnswers> = {}) =>
  ({ transferee: {}, interestAfterPercent: 8, ...over }) as ForeignCorporationTransferAnswers;

describe("Form 926 cash rule (special-rules::b01)", () => {
  it('"at least 10% of the total voting power or the total value" reports the cash', () => {
    expect(CASH_OWNERSHIP_PERCENT).toBe(10);
    expect(cashIsReportable(5000, undefined, 10)).toBe(true);
    expect(cashIsReportable(5000, undefined, 9.99)).toBe(false);
  });

  it('cash "more than $100,000" in the 12 months ending on the date reports it; exactly $100,000 does not', () => {
    expect(CASH_TWELVE_MONTH_LIMIT).toBe(100_000);
    expect(cashIsReportable(100000, undefined, 2)).toBe(false);
    expect(cashIsReportable(100001, undefined, 2)).toBe(true);
    expect(cashIsReportable(60000, 100001, 2)).toBe(true);
  });

  it("a missing amount or ownership counts toward filing", () => {
    expect(cashIsReportable(undefined, undefined, 2)).toBe(true);
    expect(cashIsReportable(5000, undefined, undefined)).toBe(true);
  });
});

describe("Form 926 stock exception (exceptions-to-filing::b02)", () => {
  it("under 5% after the transfer, with no gain recognized and no agreement: excepted", () => {
    expect(STOCK_EXCEPTION_PERCENT).toBe(5);
    expect(
      stockIsExcepted(answers({ property: [stock()], interestAfterPercent: 4.9 }), false),
    ).toBe(true);
    expect(stockIsExcepted(answers({ property: [stock()], interestAfterPercent: 5 }), false)).toBe(
      false,
    );
  });

  it('"in all cases in which a GRA is filed" the stock is reported (special-rules::b02)', () => {
    expect(stockIsExcepted(answers({ property: [stock()], interestAfterPercent: 1 }), true)).toBe(
      false,
    );
  });

  it("a recognized gain is not the nonrecognition case: reported", () => {
    const gain = answers({ property: [stock({ gainRecognized: 900 })], interestAfterPercent: 1 });
    expect(stockIsExcepted(gain, false)).toBe(false);
  });

  it("built-in-loss stock omitting gainRecognized qualifies for <5% nonrecognition (926-F2)", () => {
    const loss = stock({ fairMarketValue: 30000, basis: 50000, gainRecognized: undefined });
    expect(stockIsExcepted(answers({ property: [loss], interestAfterPercent: 4 }), false)).toBe(
      true,
    );
    const roundedLoss = stock({
      fairMarketValue: 30000.4,
      basis: 30000.6,
      gainRecognized: undefined,
    });
    expect(
      stockIsExcepted(answers({ property: [roundedLoss], interestAfterPercent: 4 }), false),
    ).toBe(true);
    const breakEven = stock({ fairMarketValue: 30000, basis: 30000, gainRecognized: undefined });
    expect(
      stockIsExcepted(answers({ property: [breakEven], interestAfterPercent: 4 }), false),
    ).toBe(false);
    const missingBasis = {
      kind: "stock_or_securities" as const,
      transferDate: DATE,
      description: "Shares",
      fairMarketValue: 30000,
    };
    expect(
      stockIsExcepted(answers({ property: [missingBasis], interestAfterPercent: 4 }), false),
    ).toBe(false);
    expect(stockIsExcepted(answers({ property: [loss], interestAfterPercent: 4 }), true)).toBe(
      false,
    );
  });

  it("exception 1 (section 354/356 reorganization) exempts stock unless a GRA is filed (926-F3)", () => {
    const reorg = answers({
      property: [stock({ gainRecognized: 5000 })],
      interestAfterPercent: 25,
      section354Or356ReorganizationException: true,
    });
    expect(stockIsExcepted(reorg, false)).toBe(true);
    expect(stockIsExcepted({ ...reorg, interestAfterPercent: undefined }, false)).toBe(true);
    expect(stockIsExcepted(reorg, true)).toBe(false);
  });

  it("exception 3a/3b (properly reported taxable stock transfer) exempts stock unless a GRA is filed (926-F3)", () => {
    const taxable = answers({
      property: [stock({ fairMarketValue: 60000, basis: 20000, gainRecognized: 40000 })],
      interestAfterPercent: 7,
      taxableStockTransferProperlyReported: true,
    });
    expect(stockIsExcepted(taxable, false)).toBe(true);
    expect(stockIsExcepted({ ...taxable, interestAfterPercent: 2 }, false)).toBe(true);
    expect(stockIsExcepted(taxable, true)).toBe(false);
  });

  it("Regulations section 1.83-6(d)(1) exempts stock with defined FMVs totaling <= $100,000 unless a GRA is filed (926-F3)", () => {
    const atLimit = answers({
      property: [
        stock({ fairMarketValue: 60000, basis: 10000, gainRecognized: 50000 }),
        stock({ fairMarketValue: 40000, basis: 10000, gainRecognized: 30000 }),
      ],
      interestAfterPercent: 12,
      section83DeemedTransfer: true,
    });
    expect(stockIsExcepted(atLimit, false)).toBe(true);
    expect(stockIsExcepted(atLimit, true)).toBe(false);

    const overLimit = answers({
      property: [
        stock({ fairMarketValue: 60000, basis: 10000, gainRecognized: 50000 }),
        stock({ fairMarketValue: 40001, basis: 10000, gainRecognized: 30001 }),
      ],
      interestAfterPercent: 12,
      section83DeemedTransfer: true,
    });
    expect(stockIsExcepted(overLimit, false)).toBe(false);

    const missingFmv = answers({
      property: [
        stock({ fairMarketValue: 40000, basis: 10000, gainRecognized: 30000 }),
        { kind: "stock_or_securities", transferDate: DATE, description: "Shares", basis: 10000 },
      ],
      interestAfterPercent: 12,
      section83DeemedTransfer: true,
    });
    expect(stockIsExcepted(missingFmv, false)).toBe(false);
  });
});

describe("Form 926 who reports", () => {
  it("other property and intangibles are always reported", () => {
    expect(isReportable(answers({ property: [property()], interestAfterPercent: 1 }), false)).toBe(
      true,
    );
    expect(isReportable(answers({ intangibles: [intangible()] }), false)).toBe(true);
  });

  it("small cash and excepted stock together file nothing; either one reported files", () => {
    const small = { cash: { amount: 20000, transferDate: DATE }, interestAfterPercent: 2 };
    expect(isReportable(answers({ ...small, property: [stock()] }), false)).toBe(false);
    expect(isReportable(answers({ ...small, property: [stock()] }), true)).toBe(true);
    expect(isReportable(answers({ ...small, cash: { amount: 120000 } }), false)).toBe(true);
  });

  it("a fact with no property at all is reported, so the form lists what is missing", () => {
    expect(isReportable(answers(), false)).toBe(true);
  });
});

describe("Form 926 Section B rows", () => {
  it('other property: "subject to full gain recognition under the general rule of section 367(a)(1)" (section-b::b01)', () => {
    expect(gainOf(property())).toBe(30000);
    expect(gainOf(property({ fairMarketValue: 20000 }))).toBe(0);
    expect(gainOf(property({ kind: "inventory", fairMarketValue: 12000.6, basis: 4000.4 }))).toBe(
      8001,
    );
  });

  it("stock takes the stated gain: a gain recognition agreement can defer it", () => {
    expect(gainOf(stock())).toBe(0);
    expect(gainOf(stock({ gainRecognized: 4500.5 }))).toBe(4501);
  });

  it("a built-in loss row has no column (e), stock included (DECISION 926-1)", () => {
    const loss = stock({ fairMarketValue: 100, basis: 300 });
    expect(categoryOf(loss)).toBe("built_in_loss");
    expect(gainOf(loss)).toBeUndefined();
    expect(categoryOf(property({ kind: "inventory" }))).toBe("inventory");
    expect(categoryOf(stock())).toBe("stock");
  });

  it('extra rows: "See Supplemental" on the last row with the aggregated amounts (part-iii-information::b01)', () => {
    const items = [1, 2, 3, 4].map((value) => ({ value }));
    const laid = layoutOf(items, 2, (rest) => ({ value: sum(...rest.map((each) => each.value)) }));
    expect(laid.rows).toEqual([{ value: 1 }, { value: 9 }]);
    expect(laid.additional).toEqual([{ value: 2 }, { value: 3 }, { value: 4 }]);
    expect(layoutOf(items, 4, () => ({ value: 0 })).additional).toEqual([]);
  });

  it("three stock rows fill the two stock rows: the second is the aggregate", () => {
    const shares = [1, 2, 3].map((lot) =>
      stock({ description: `Lot ${lot}`, fairMarketValue: lot * 1000, basis: lot * 100 }),
    );
    const section = sectionBOf(shares);
    expect(section.stock.rows.map((row) => row.description)).toEqual(["Lot 1", SEE_SUPPLEMENTAL]);
    expect(section.stock.rows[1]).toMatchObject({ fairMarketValue: 5000, basis: 500, gain: 0 });
    expect(section.stock.rows[1].transferDate).toBeUndefined();
  });

  it("the totals add every printed row; column (e) leaves out the built-in loss rows", () => {
    const section = sectionBOf([
      stock({ fairMarketValue: 400000, basis: 90000 }),
      property({ kind: "inventory", fairMarketValue: 60000, basis: 42000 }),
      property({ fairMarketValue: 85000, basis: 25000 }),
      property({ fairMarketValue: 20000, basis: 32000 }),
    ]);
    expect(sectionBTotals(section)).toEqual({
      fairMarketValue: 565000,
      basis: 189000,
      gain: 78000,
    });
  });
});

describe("Form 926 Section C", () => {
  it("each row prints its columns; the totals add (d), (e) and (f)", () => {
    const section = sectionCOf([
      intangible(),
      intangible({ indefiniteUsefulLife: true, usefulLifeYears: undefined, incomeInclusion: 0 }),
    ]);
    expect(section.rows.map((row) => row.usefulLife)).toEqual(["10", "indefinite"]);
    expect(sectionCTotals(section)).toEqual({
      armsLengthPrice: 200000,
      basis: 10000,
      incomeInclusion: 4000,
    });
  });

  it("ten intangibles fill nine rows: the ninth is the aggregate of the last two", () => {
    const ten = Array.from({ length: 10 }, (_, index) =>
      intangible({ description: `IP ${index + 1}` }),
    );
    const section = sectionCOf(ten);
    expect(section.rows).toHaveLength(9);
    expect(section.rows[8]).toMatchObject({
      description: SEE_SUPPLEMENTAL,
      armsLengthPrice: 200000,
    });
    expect(sectionCTotals(section).armsLengthPrice).toBe(1000000);
  });

  it('line 14a: a life "reasonably anticipated to exceed 20 years"; 20 is not over; indefinite is line 14b', () => {
    expect(TWENTY_YEARS).toBe(20);
    expect(anyOverTwentyYears([intangible({ usefulLifeYears: 20 })])).toBe(false);
    expect(anyOverTwentyYears([intangible({ usefulLifeYears: 21 })])).toBe(true);
    const indefinite = intangible({ indefiniteUsefulLife: true, usefulLifeYears: undefined });
    expect(anyOverTwentyYears([indefinite])).toBe(false);
    expect(anyIndefinite([indefinite])).toBe(true);
  });
});

describe("Form 926 line 1 (line-1::b01)", () => {
  it('"Yes" for a specified 10%-owned foreign corporation that is not a CFC; "No" for a CFC', () => {
    expect(isSpecifiedNotControlled(true, false)).toBe(true);
    expect(isSpecifiedNotControlled(true, true)).toBe(false);
    expect(isSpecifiedNotControlled(false, false)).toBe(false);
  });
});
