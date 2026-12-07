/*
 * Schedule M (Form 5471) arithmetic: the published divide-by example, the
 * translation and rounding of each box, the totals, the zero schedule and the
 * average rate.
 */

import { describe, expect, it } from "vitest";
import type {
  ForeignCorporationFactValue,
  ForeignCorporationTransactionsFactValue,
} from "../../../../src/facts/index.js";
import {
  scheduleMRate,
  withFourPlaces,
} from "../../../../src/federal/5471-schedule-m/averageRate.js";
import {
  inDollars,
  SCHEDULE_M_COLUMNS,
  scheduleMLines,
} from "../../../../src/federal/5471-schedule-m/lines.js";
import type { UnitsPerDollar } from "../../../../src/money.js";

const rate = (value: number) => value as UnitsPerDollar;
const CAD_2025 = rate(1.398);

describe("the divide-by convention", () => {
  it("Instructions for Form 5471, Reporting exchange rates example: 30,255,400 yen at 108.8593 is 277,931 dollars", () => {
    // irs-5471-inst-2025::sec::other-reporting-requirements::b02 and b03.
    expect(inDollars(30255400, rate(108.8593))).toBe(277931);
  });

  it("a U.S. dollar amount is rounded, not translated", () => {
    expect(inDollars(1234.5, undefined)).toBe(1235);
    expect(inDollars(undefined, CAD_2025)).toBeUndefined();
  });

  it("the rate prints with at least four places", () => {
    expect(withFourPlaces("1.398")).toBe("1.3980");
    expect(withFourPlaces("149.632")).toBe("149.6320");
    expect(withFourPlaces("108.8593")).toBe("108.8593");
    expect(withFourPlaces("1")).toBe("1.0000");
  });
});

const EVERY_RECEIPT: ForeignCorporationTransactionsFactValue = {
  salesOfInventory: { filer: 1000, filerDomesticEntities: 2000 },
  salesOfTangibleProperty: { filerForeignEntities: 3000 },
  salesOfPropertyRights: { otherUsShareholders: 4000 },
  platformContributionsReceived: { controllingCorporationShareholders: 5000 },
  costSharingReceived: { filer: 600 },
  servicesCompensationReceived: { filer: 700 },
  commissionsReceived: { filer: 800 },
  rentsAndRoyaltiesReceived: { filer: 900 },
  hybridDividendsReceived: { filerForeignEntities: 1100 },
  dividendsReceived: { filerForeignEntities: 1200 },
  interestReceived: { filer: 1300 },
  insurancePremiumsReceived: { filerDomesticEntities: 1400 },
  loanGuaranteeFeesReceived: { filerDomesticEntities: 1500 },
  otherAmountsReceived: [{ description: "Recharges", amounts: { filer: 1600 } }],
  purchasesOfInventory: { filer: 100, filerDomesticEntities: 200 },
  hybridDividendsPaid: { otherUsShareholders: 300 },
  dividendsPaid: { filer: 400, otherUsShareholders: 500 },
  insurancePremiumsPaid: { controllingCorporationShareholders: 600 },
  otherAmountsPaid: [
    { description: "Warranty", amounts: { filer: 700 } },
    { description: "Freight", amounts: { filer: 800, filerForeignEntities: 50 } },
  ],
  accountsPayable: { filer: 10 },
  amountsBorrowed: { filerDomesticEntities: 20 },
  accountsReceivable: { filerForeignEntities: 30 },
  amountsLoaned: { otherUsShareholders: 40 },
};

describe("lines 15 and 30", () => {
  const lines = scheduleMLines(EVERY_RECEIPT, undefined);

  it("each total equals the sum of its printed lines, column by column", () => {
    for (const { column } of SCHEDULE_M_COLUMNS) {
      const receipts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(
        (line) => lines[line]?.[column] ?? 0,
      );
      const payments = [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29].map(
        (line) => lines[line]?.[column] ?? 0,
      );
      expect(lines[15]?.[column] ?? 0).toBe(receipts.reduce((left, right) => left + right, 0));
      expect(lines[30]?.[column] ?? 0).toBe(payments.reduce((left, right) => left + right, 0));
    }
  });

  it("the stated amounts give the expected totals", () => {
    expect(lines[15]).toEqual({ b: 6900, c: 4900, d: 5300, e: 4000, f: 5000 });
    expect(lines[30]).toEqual({ b: 2000, c: 200, d: 50, e: 800, f: 600 });
  });

  it("the balances of lines 31 to 34 are in no total", () => {
    expect(lines[31]).toEqual({ b: 10 });
    expect(lines[34]).toEqual({ e: 40 });
  });

  it("a column with no amount is blank on its total, not 0", () => {
    const only = scheduleMLines({ commissionsReceived: { filer: 500 } }, undefined);
    expect(only[15]).toEqual({ b: 500 });
    expect(only[30]).toEqual({});
  });

  it("the totals add the rounded lines: each box rounds first", () => {
    // 0.70 CAD / 1.398 = $0.50 → $1 on each line; the total is the $2 the form shows.
    const value = { salesOfInventory: { filer: 0.7 }, commissionsReceived: { filer: 0.7 } };
    const translated = scheduleMLines(value, CAD_2025);
    expect(translated[1]).toEqual({ b: 1 });
    expect(translated[7]).toEqual({ b: 1 });
    expect(translated[15]).toEqual({ b: 2 });
  });
});

describe("lines 14 and 29: the attached statement's rows", () => {
  it("add in the functional currency, with the cents, and translate once", () => {
    // Two rows of 0.70 CAD: $1.0014 → $1, not $1 + $1.
    const value: ForeignCorporationTransactionsFactValue = {
      otherAmountsReceived: [
        { description: "A", amounts: { filer: 0.7 } },
        { description: "B", amounts: { filer: 0.7 } },
      ],
    };
    expect(scheduleMLines(value, CAD_2025)[14]).toEqual({ b: 1 });
  });
});

describe("a schedule with no amount", () => {
  it("prints 0 on lines 15 and 30 of column (b), and nothing else", () => {
    const lines = scheduleMLines({}, CAD_2025);
    expect(lines[15]).toEqual({ b: 0 });
    expect(lines[30]).toEqual({ b: 0 });
    expect(lines[1]).toEqual({});
    expect(lines[34]).toEqual({});
  });

  it("a schedule with only balances prints no total", () => {
    const lines = scheduleMLines({ amountsLoaned: { filer: 5000 } }, undefined);
    expect(lines[15]).toEqual({});
    expect(lines[30]).toEqual({});
  });
});

const corporation = (over: Partial<ForeignCorporationFactValue>): ForeignCorporationFactValue =>
  ({
    functionalCurrency: "CAD",
    periodBeginning: "2025-01-01",
    periodEnding: "2025-12-31",
    ...over,
  }) as ForeignCorporationFactValue;

describe("the average rate (26 CFR 1.6038-2(h), 1.989(b)-1)", () => {
  it("a calendar-year 2025 corporation takes the H.10 business-day average rounded to four places", () => {
    const found = scheduleMRate(corporation({}));
    expect(found).toMatchObject({ ok: true, code: "CAD", rate: 1.3973, printed: "1.3973" });
  });

  it("a U.S. dollar corporation translates nothing, whatever its tax year", () => {
    const found = scheduleMRate(
      corporation({ functionalCurrency: "USD", periodBeginning: "2024-07-01" }),
    );
    expect(found).toEqual({ ok: true, code: "USD", rate: undefined, printed: "1.0000" });
  });

  it("a fiscal or short tax year covered by H.10 averages its own business days", () => {
    const fiscal = scheduleMRate(
      corporation({ periodBeginning: "2024-07-01", periodEnding: "2025-06-30" }),
    );
    expect(fiscal.ok).toBe(true);
    const short = scheduleMRate(corporation({ periodBeginning: "2025-03-15" }));
    expect(short.ok).toBe(true);
  });

  it("a tax year outside the H.10 table or with reversed dates is a gap", () => {
    const early = scheduleMRate(
      corporation({ periodBeginning: "1960-01-01", periodEnding: "1960-12-31" }),
    );
    expect(early.ok).toBe(false);
    const reversed = scheduleMRate(
      corporation({ periodBeginning: "2025-12-31", periodEnding: "2025-01-01" }),
    );
    expect(reversed.ok).toBe(false);
  });

  it("a currency the engine lacks is a gap", () => {
    expect(scheduleMRate(corporation({ functionalCurrency: "CZK" })).ok).toBe(false);
  });
});
