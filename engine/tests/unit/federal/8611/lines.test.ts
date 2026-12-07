/*
 * Form 8611's pure arithmetic (federal/8611/lines.ts, interest.ts). The current
 * instructions (Rev. December 2021) have no example with numbers; the Line 7
 * example of the prior revision (Form 8611, Rev. 1-2006, page 3) checks lines
 * 3 to 7, and needs no yearly amount. The rest are limit tests.
 */

import { describe, expect, it } from "vitest";
import {
  INVALID_FILED_AND_PAID_ON,
  NO_PRIOR_YEAR_CREDIT,
  PAST_RATE_TABLE,
  recaptureInterest,
} from "../../../../src/federal/8611/interest.js";
import {
  LINE_E_DECIMAL_PLACES,
  basisDecreasePercentage,
  decimalDigits,
  decimalText,
  line2Worksheet,
  netRecapture,
  ownPartLines,
  recaptureLines,
  recapturePercentage,
  subsequentPartialDecreaseRecapture,
  timesDecimal,
  unusedAcceleratedPortion,
  yearOfCompliancePeriod,
} from "../../../../src/federal/8611/lines.js";

const decrease = (first: number, prior: number, yearEnd: number) =>
  ({
    kind: "decrease",
    firstYearQualifiedBasis: first,
    priorYearEndQualifiedBasis: prior,
    yearEndQualifiedBasis: yearEnd,
  }) as const;

describe("Form 8611 (Rev. 1-2006), Line 7 example: $270 of Year 1 credit", () => {
  it("Year 2: a 20% reduction recaptures $18 ($270 × .333 × .2)", () => {
    const lines = ownPartLines({
      credits: [270],
      worksheets: [],
      line4: recapturePercentage(2)!,
      line6: basisDecreasePercentage(decrease(100, 100, 80)),
      acceleratedPortionRecapturedEarlier: 0,
    });
    expect(lines).toMatchObject({ line3: 270, line4: 333, line5: 90, line6: 200, line7: 18 });
  });

  it("Year 4: a 30% reduction recaptures $9 ($27 less the $18 of Year 2)", () => {
    const lines = ownPartLines({
      credits: [270],
      worksheets: [],
      line4: recapturePercentage(4)!,
      line6: basisDecreasePercentage(decrease(100, 100, 70)),
      acceleratedPortionRecapturedEarlier: 18,
    });
    expect(lines).toMatchObject({ line5: 90, line6: 300, line7: 9 });
  });

  it("takes the earlier recapture off line 5 × line 6 on a full disposition", () => {
    const lines = ownPartLines({
      credits: [90000, 63000],
      worksheets: [],
      line4: recapturePercentage(3)!,
      line6: basisDecreasePercentage({ kind: "disposition" }),
      acceleratedPortionRecapturedEarlier: 8991,
    });
    // Year 1 $90k + Year 2 $63k = $153k; line 5 = $50,949; full disposition less $8,991 Year 2 recapture = $41,958.
    expect(lines).toMatchObject({ line5: 50949, line6: 1000, line7: 41958 });
  });
});

describe("line 4: the table (line-4::b01)", () => {
  it.each([
    [1, undefined],
    [2, 333],
    [11, 333],
    [12, 267],
    [13, 200],
    [14, 133],
    [15, 67],
    [16, undefined],
  ])("year %i of the compliance period: %s", (year, expected) => {
    expect(recapturePercentage(year)).toBe(expected);
  });

  it("counts the first credit year as year 1", () => {
    expect(yearOfCompliancePeriod(2018, 2025)).toBe(8);
    expect(yearOfCompliancePeriod(2025, 2025)).toBe(1);
  });
});

describe("line 6: the percentage decrease (line-6::b01)", () => {
  it("is 1.000 for a disposition and for a fall below the minimum set-aside", () => {
    expect(basisDecreasePercentage({ kind: "disposition" })).toBe(1000);
    expect(basisDecreasePercentage({ kind: "below_minimum_set_aside" })).toBe(1000);
  });

  it("is 0 when the basis did not fall this year", () => {
    expect(basisDecreasePercentage(decrease(1000, 800, 800))).toBe(0);
    expect(basisDecreasePercentage(decrease(1000, 800, 900))).toBe(0);
  });

  it("is 0 while the decrease only uses up additions after the first year", () => {
    expect(basisDecreasePercentage(decrease(1000, 1200, 1000))).toBe(0);
  });

  it("counts only the first-year basis lost when the decrease passes the additions", () => {
    expect(basisDecreasePercentage(decrease(1000, 1200, 900))).toBe(100);
  });

  it("reads the year-end amounts as totals with the additions included", () => {
    // $500,000 first year, $100,000 of additions: a fall from $600,000 to $550,000 is within them.
    expect(basisDecreasePercentage(decrease(500000, 600000, 550000))).toBe(0);
    // pedron: $2,400,000 first year, $120,000 of additions, $2,520,000 to $1,980,000.
    expect(basisDecreasePercentage(decrease(2400000, 2520000, 1980000))).toBe(175);
  });

  it("rounds to 3 places, to the nearest", () => {
    expect(basisDecreasePercentage(decrease(3, 3, 2))).toBe(333);
    expect(basisDecreasePercentage(decrease(3, 3, 1))).toBe(667);
  });

  it("is never more than 1.000", () => {
    expect(basisDecreasePercentage(decrease(1000, 1000, 0))).toBe(1000);
  });

  it("measures a subsequent partial decrease against prior year-end non-addition basis, not Year 1 cumulatively (8611-F1)", () => {
    // Year 1 $1,000,000 -> Year 2 $700,000 -> Year 3 $600,000: current-year drop is $100k / $700k = .143, not $400k / $1M = .400.
    expect(basisDecreasePercentage(decrease(1000000, 700000, 600000))).toBe(143);
    // Dropping all remaining basis ($700k -> $0) is a 1.000 decrease during the current year.
    expect(basisDecreasePercentage(decrease(1000000, 700000, 0))).toBe(1000);
  });
});

describe("the Line 2 Worksheet (part-i::b01)", () => {
  it("follows lines a to i", () => {
    const worksheet = line2Worksheet({
      line10: 700,
      line11: 300,
      line14Step1Decimal: 0.25,
      line15: 12,
      line16: 9,
    });
    expect(worksheet).toEqual({
      lineA: 700,
      lineB: 1400,
      lineC: 300,
      lineD: 1100,
      lineE: 2500,
      lineF: 275,
      lineG: 825,
      lineH: 750,
      lineI: 619,
    });
  });

  it("carries line e to 4 decimal places per Form 8609-A line 14 step 1 (8611-F2)", () => {
    const worksheet = line2Worksheet({
      line10: 50000,
      line11: 0,
      line14Step1Decimal: 0.0625,
      line15: 1,
      line16: 1,
    });
    expect(worksheet).toMatchObject({
      lineD: 100000,
      lineE: 625,
      lineF: 6250,
      lineG: 93750,
      lineH: 1000,
      lineI: 93750,
    });
  });

  it("enters 0 on line e when line 14 does not apply", () => {
    const worksheet = line2Worksheet({
      line10: 500,
      line11: 0,
      line14Step1Decimal: 0,
      line15: 10,
      line16: 10,
    });
    expect(worksheet).toMatchObject({
      lineD: 1000,
      lineF: 0,
      lineG: 1000,
      lineH: 1000,
      lineI: 1000,
    });
  });

  it("line 2 adds the i amounts of every worksheet", () => {
    const one = line2Worksheet({
      line10: 100,
      line11: 0,
      line14Step1Decimal: 0,
      line15: 1,
      line16: 1,
    });
    const lines = ownPartLines({
      credits: [1000, 1000],
      worksheets: [one, one],
      line4: 333,
      line6: 0,
      acceleratedPortionRecapturedEarlier: 0,
    });
    expect(lines.line2).toBe(400);
    expect(lines.line3).toBe(lines.line1 - lines.line2);
  });
});

describe("lines 1 to 7", () => {
  it("line 1 adds the credits with their cents and rounds the total", () => {
    const lines = ownPartLines({
      credits: [100.4, 100.4],
      worksheets: [],
      line4: 333,
      line6: 0,
      acceleratedPortionRecapturedEarlier: 0,
    });
    expect(lines.line1).toBe(201);
  });

  it("line 7 is never below 0 when the earlier recapture is larger", () => {
    const lines = ownPartLines({
      credits: [270],
      worksheets: [],
      line4: 333,
      line6: 100,
      acceleratedPortionRecapturedEarlier: 18,
    });
    expect(lines.line7).toBe(0);
  });

  it("a disposition recaptures all of line 5", () => {
    const lines = ownPartLines({
      credits: [9000],
      worksheets: [],
      line4: 333,
      line6: 1000,
      acceleratedPortionRecapturedEarlier: 0,
    });
    expect(lines.line7).toBe(lines.line5);
  });
});

describe("subsequent partial decreases: IRC §§ 42(j)(2) and 42(j)(4)(B) (8611-F1)", () => {
  it("computes per-year recapture on a second monotonic basis drop without overstating Year 2", () => {
    const result = subsequentPartialDecreaseRecapture(
      decrease(1000000, 700000, 600000),
      [
        { taxYear: 2023, netCredit: 90000, qualifiedBasis: 1000000 },
        { taxYear: 2024, netCredit: 63000, qualifiedBasis: 700000 },
      ],
      333,
      8991,
    );
    expect(result).toEqual({
      kind: "figured",
      line7: 5994,
      perYearWeights: [
        { taxYear: 2023, weight: 2997 },
        { taxYear: 2024, weight: 2997 },
      ],
    });
  });

  it("never double-recaptures a dip-and-recovery year on a deeper subsequent drop", () => {
    /*
     * Year 1: $1M ($90k), Year 2 dipped to $800k ($72k, recaptured 20% of Y1), Year 3 recovered to $1M ($90k), Year 4 drops to $700k.
     * Y1 loses $800k->$700k (10% = $2,997); Y2 loses $800k->$700k (12.5% = $2,997); Y3 loses $1M->$700k (30% = $8,991).
     */
    const result = subsequentPartialDecreaseRecapture(
      decrease(1000000, 1000000, 700000),
      [
        { taxYear: 2022, netCredit: 90000, qualifiedBasis: 1000000 },
        { taxYear: 2023, netCredit: 72000, qualifiedBasis: 800000 },
        { taxYear: 2024, netCredit: 90000, qualifiedBasis: 1000000 },
      ],
      333,
      5994,
    );
    expect(result).toEqual({
      kind: "figured",
      line7: 14985,
      perYearWeights: [
        { taxYear: 2022, weight: 2997 },
        { taxYear: 2023, weight: 2997 },
        { taxYear: 2024, weight: 8991 },
      ],
    });
  });

  it("reports missing_basis when per-year basis is absent on a subsequent partial decrease", () => {
    expect(
      subsequentPartialDecreaseRecapture(
        decrease(1000000, 700000, 600000),
        [
          { taxYear: 2023, netCredit: 90000 },
          { taxYear: 2024, netCredit: 63000 },
        ],
        333,
        0,
      ),
    ).toEqual({ kind: "missing_basis" });
    expect(
      subsequentPartialDecreaseRecapture(
        decrease(1000000, 1000000, 800000),
        [
          { taxYear: 2023, netCredit: 90000 },
          { taxYear: 2024, netCredit: 90000 },
        ],
        333,
        500,
      ),
    ).toEqual({ kind: "missing_basis" });
  });

  it("returns not_applicable for a first decrease or a full disposition", () => {
    expect(
      subsequentPartialDecreaseRecapture(
        decrease(1000000, 1000000, 700000),
        [{ taxYear: 2024, netCredit: 90000 }],
        333,
        0,
      ),
    ).toEqual({ kind: "not_applicable" });
    expect(
      subsequentPartialDecreaseRecapture(
        { kind: "disposition" },
        [
          { taxYear: 2023, netCredit: 90000 },
          { taxYear: 2024, netCredit: 63000 },
        ],
        333,
        8991,
      ),
    ).toEqual({ kind: "not_applicable" });
  });
});

describe("lines 9 to 15 (line-9::b01, line-13::b01)", () => {
  it("line 9 takes the unused credits less those from additions, times lines 4 and 6", () => {
    expect(unusedAcceleratedPortion(3000, 200, 333, 175)).toBe(163);
    expect(unusedAcceleratedPortion(0, 0, 333, 1000)).toBe(0);
  });

  it("line 9 is never more than the unused credits", () => {
    expect(unusedAcceleratedPortion(5000, 0, 333, 1000)).toBeLessThanOrEqual(5000);
  });

  it("line 10 is never below 0", () => {
    expect(netRecapture(100, 150)).toBe(0);
    expect(netRecapture(150, 100)).toBe(50);
  });

  it("line 14 and line 15 are each 0 when the other holds the difference", () => {
    const tax = recaptureLines(163, 4203, 1205, 3000);
    expect(tax).toMatchObject({ line12: 5408, line13: 2837, line14: 2571, line15: 0 });
    const carry = recaptureLines(500, 1000, 50, 4000);
    expect(carry).toMatchObject({ line12: 1050, line13: 3500, line14: 0, line15: 2450 });
  });

  it("line 14 less line 15 is line 12 less line 13", () => {
    const lines = recaptureLines(10, 700, 20, 900);
    expect(lines.line14 - lines.line15).toBe(lines.line12 - lines.line13);
  });
});

describe("line 11: the interest (line-11::b01)", () => {
  it("is 0 when line 10 is 0", () => {
    expect(recaptureInterest(0, [{ taxYear: 2024, weight: 1 }], 2025)).toEqual({
      kind: "figured",
      amount: 0,
    });
  });

  it("compounds daily from April 15, 2025 to April 15, 2026: $1,000 gives $72", () => {
    expect(recaptureInterest(1000, [{ taxYear: 2024, weight: 1 }], 2025)).toEqual({
      kind: "figured",
      amount: 72,
    });
  });

  it("shares line 10 among the prior years by their credit", () => {
    const years = [
      { taxYear: 2023, weight: 6000 },
      { taxYear: 2024, weight: 4000 },
    ];
    expect(recaptureInterest(1000, years, 2025)).toEqual({ kind: "figured", amount: 124 });
  });

  it("is a gap with no prior year credit", () => {
    expect(recaptureInterest(1000, [], 2025)).toEqual({
      kind: "gap",
      reason: NO_PRIOR_YEAR_CREDIT,
    });
  });

  it("is a gap for a day before the rate table", () => {
    expect(recaptureInterest(1000, [{ taxYear: 1985, weight: 1 }], 2025)).toEqual({
      kind: "gap",
      reason: PAST_RATE_TABLE,
    });
  });

  it("stops interest on an earlier filed-and-paid date, prong (b) of line 11 (8611-F3)", () => {
    const years = [{ taxYear: 2024, weight: 1 }];
    // Through April 15, 2026: $721.
    expect(recaptureInterest(10000, years, 2025)).toEqual({ kind: "figured", amount: 721 });
    // Filed and fully paid on February 15, 2026: $604 ($117 less).
    expect(recaptureInterest(10000, years, 2025, "2026-02-15")).toEqual({
      kind: "figured",
      amount: 604,
    });
    // After the due date still stops at April 15, 2026.
    expect(recaptureInterest(10000, years, 2025, "2026-06-01")).toEqual({
      kind: "figured",
      amount: 721,
    });
    // Malformed date returns a named gap.
    expect(recaptureInterest(10000, years, 2025, "not-a-date")).toEqual({
      kind: "gap",
      reason: INVALID_FILED_AND_PAID_ON,
    });
  });
});

describe("printing a decimal", () => {
  it("leaves the digit before the point empty below 1", () => {
    expect(decimalDigits(333)).toEqual({ whole: "", decimal: "333" });
    expect(decimalDigits(67)).toEqual({ whole: "", decimal: "067" });
    expect(decimalDigits(1000)).toEqual({ whole: "1", decimal: "000" });
    expect(decimalText(250)).toBe(".250");
    expect(decimalText(625, LINE_E_DECIMAL_PLACES)).toBe(".0625");
    expect(decimalText(2500, LINE_E_DECIMAL_PLACES)).toBe(".2500");
  });

  it("an amount times a printed decimal rounds to the nearest dollar", () => {
    expect(timesDecimal(81781, 333)).toBe(27233);
  });
});
