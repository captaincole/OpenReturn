/*
 * Schedule L (Form 1118) arithmetic (federal/1118-schedule-l/lines.ts and
 * plan.ts): the published example, then limit tests that need no source (a
 * subtotal equals its rows, each part's printed limit, each edge).
 */

import { describe, expect, it } from "vitest";
import type {
  Form1118ContestedTax,
  Form1118RedeterminationRow,
  Form1118ScheduleLValue,
} from "../../../../src/facts/index.js";
import {
  printedRate,
  rateOf,
  redeterminedDirectTaxes,
  rowAmounts,
  subtotalOf,
  twoYearRuleDate,
} from "../../../../src/federal/1118-schedule-l/lines.js";
import {
  CASH_BASIS_GAP,
  changeRows,
  contestRows,
  fitted,
  isGap,
  reportsContest,
  scheduleLPlan,
  yearBlocks,
  type ChangeRow,
  type ContestRow,
  type Header,
  type PayorRow,
  type YearBlock,
} from "../../../../src/federal/1118-schedule-l/plan.js";

const ROW: Form1118RedeterminationRow = {
  change: "increase",
  relationBackYearEnd: "12/31/2024",
  payorName: "Payor",
  payorId: "REF00001",
  whoseTax: "filer",
  country: "GM",
  date: "06/30/2025",
  foreignTaxYearEnd: "12/31/2024",
  payorIncomeSubjectToTax: 100_000,
  amountInLocalCurrency: 1_000,
  payorFunctionalCurrency: "local",
  originalExchangeRate: "1",
  taxReportedOnOriginalReturn: 10_000,
};

const VALUE: Form1118ScheduleLValue = {
  code: "GEN",
  redeterminations: [],
  earlierReturns: [],
};

const HEADER: Header = {
  name: "Corp",
  identifyingNumber: "00-0000001",
  fiscalYear: undefined,
  code: "GEN",
  country: undefined,
  poolingYearElection: false,
};

const row = (overrides: Partial<Form1118RedeterminationRow>) => ({ ...ROW, ...overrides });
const blocks = (slots: ReturnType<typeof yearBlocks>) => slots as YearBlock[];
const payor = (block: YearBlock, index: number) => block.rows[index] as PayorRow;

describe("the who-must-file example (irs-1118-schl-inst-2025::sec::who-must-file::b02, b03)", () => {
  /*
   * "In U.S. tax year 1, a taxpayer took into account $2 million of Country X foreign income
   * taxes ... In year 3, Country X assessed an additional $1 million ... The relation back year
   * is U.S. tax year 1." Dollars at a rate of 1.
   */
  const assessed = row({
    relationBackYearEnd: "12/31/2023",
    amountInLocalCurrency: 1_000_000,
    taxReportedOnOriginalReturn: 2_000_000,
  });
  const value: Form1118ScheduleLValue = {
    ...VALUE,
    redeterminations: [assessed],
    earlierReturns: [
      {
        relationBackYearEnd: "12/31/2023",
        directTaxes: 2_000_000,
        creditClaimed: 0,
        usTaxLiability: 0,
      },
    ],
  };

  it("Part I reports it under year 1, and the revised tax is $3 million", () => {
    const [block] = blocks(yearBlocks("Part I", [assessed]));
    expect(block!.yearEnd).toBe("12/31/2023");
    expect(payor(block!, 0).amounts).toMatchObject({
      col10: 1_000_000,
      col11: 2_000_000,
      col12: 3_000_000,
    });
  });

  it("Part III column 2 is the $3 million redetermined direct tax of year 1", () => {
    const [change] = changeRows(value, true) as ChangeRow[];
    expect(change!.directTaxes).toBe(3_000_000);
    expect(change!.foreignCorporationChanged).toBe(false);
  });
});

describe("one payor row", () => {
  it("column 10 divides column 7 by column 9, rounded to the dollar; column 12 adds in Part I", () => {
    // 18,500 ÷ 0.7823 = 23,648.22 → 23,648; 23,648 + 290,400.
    const amounts = rowAmounts(
      row({
        amountInLocalCurrency: 18_500,
        originalExchangeRate: "0.7823",
        taxReportedOnOriginalReturn: 290_400,
      }),
    );
    expect(amounts).toEqual({
      col6: 100_000,
      col7: 18_500,
      col8: 18_500,
      col10: 23_648,
      col11: 290_400,
      col12: 314_048,
    });
  });

  it("column 12 subtracts in Part II", () => {
    const amounts = rowAmounts(
      row({
        change: "decrease",
        amountInLocalCurrency: 6_200,
        originalExchangeRate: "0.924",
        taxReportedOnOriginalReturn: 71_500,
      }),
    );
    expect([amounts?.col10, amounts?.col12]).toEqual([6_710, 64_790]);
  });

  it("a half dollar rounds up", () => {
    expect(rowAmounts(row({ amountInLocalCurrency: 101, originalExchangeRate: "2" }))?.col10).toBe(
      51,
    );
  });

  it("column 8 is column 10 for a dollar payor, column 7 for a local one, and the stated amount otherwise", () => {
    const dollarRow = row({
      payorFunctionalCurrency: "us_dollar",
      amountInLocalCurrency: 1_900_000,
      originalExchangeRate: "151.35",
    });
    expect(rowAmounts(dollarRow)?.col8).toBe(12_554);
    expect(
      rowAmounts(row({ amountInLocalCurrency: 41_000, originalExchangeRate: "1.3497" }))?.col8,
    ).toBe(41_000);
    expect(rowAmounts(row({ amountInFunctionalCurrency: 777.6 }))?.col8).toBe(778);
  });

  it("no rate: no amounts", () => {
    expect(rowAmounts(row({ originalExchangeRate: "" }))).toBeUndefined();
    expect(rateOf("0")).toBeUndefined();
    expect(rateOf("abc")).toBeUndefined();
  });
});

describe("column 9 as printed (reporting-exchange-rates-on-schedule-l::b01)", () => {
  it("has at least four places and keeps more", () => {
    expect(printedRate("0.924")).toBe("0.9240");
    expect(printedRate("151.35")).toBe("151.3500");
    expect(printedRate("2")).toBe("2.0000");
    expect(printedRate("17.761125")).toBe("17.761125");
  });
});

describe("the 2-year rule's date (part-ii::b01)", () => {
  it("is 24 months after the relation back year ends; a February 29 lands on February 28", () => {
    expect(twoYearRuleDate("12/31/2023")).toBe("12/31/2025");
    expect(twoYearRuleDate("02/29/2024")).toBe("02/28/2026");
    expect(twoYearRuleDate("2023-12-31")).toBeUndefined();
  });

  it("fills column 4 only for the filer's own tax", () => {
    const own = row({
      change: "decrease",
      date: undefined,
      twoYearRule: true,
      relationBackYearEnd: "12/31/2023",
    });
    const corporation = { ...own, whoseTax: "foreign_corporation" as const };
    const [block] = blocks(yearBlocks("Part II", [own, corporation]));
    expect(payor(block!, 0).date).toBe("12/31/2025");
    expect(payor(block!, 0).twoYearRule).toBe(true);
    expect(payor(block!, 1).date).toBeUndefined();
  });
});

describe("subtotals and years", () => {
  it("a subtotal equals its rows, and column 12 equals columns 10 and 11 in Part I", () => {
    const rows = [
      row({}),
      row({ amountInLocalCurrency: 2_500, taxReportedOnOriginalReturn: 4_000 }),
    ];
    const total = subtotalOf(rows.map(rowAmounts))!;
    expect(total).toEqual({ col10: 3_500, col11: 14_000, col12: 17_500 });
    expect(total.col12).toBe(total.col10 + total.col11);
    expect(subtotalOf([rowAmounts(row({})), undefined])).toBeUndefined();
  });

  it("the most recent year comes first", () => {
    const slots = blocks(
      yearBlocks("Part I", [row({ relationBackYearEnd: "12/31/2022" }), row({})]),
    );
    expect(slots.map((block) => block.yearEnd)).toEqual(["12/31/2024", "12/31/2022"]);
  });
});

describe("rows past the printed limit", () => {
  it("fitted keeps the rows that fit and puts the gap on the last printed row", () => {
    const gap = { gap: "more" };
    expect(fitted([1, 2, 3], 3, gap)).toEqual([1, 2, 3]);
    expect(fitted([1, 2, 3, 4], 3, gap)).toEqual([1, 2, gap]);
  });

  it("a fourth payor of a year makes row (3) and the subtotal a gap", () => {
    const four = [1, 2, 3, 4].map((number) => row({ payorName: `Payor ${number}` }));
    const [block] = blocks(yearBlocks("Part I", four));
    expect(payor(block!, 1).payorName).toBe("Payor 2");
    expect(isGap(block!.rows[2])).toBe(true);
    expect(isGap(block!.subtotal)).toBe(true);
  });

  it("a third relation back year makes block B a gap", () => {
    const years = ["12/31/2024", "12/31/2023", "12/31/2022"].map((yearEnd) =>
      row({ relationBackYearEnd: yearEnd }),
    );
    const slots = yearBlocks("Part II", years);
    expect((slots[0] as YearBlock).yearEnd).toBe("12/31/2024");
    expect(isGap(slots[1])).toBe(true);
    expect(changeRows({ ...VALUE, redeterminations: years }, true).map(isGap)).toEqual([
      false,
      true,
    ]);
  });

  it("a sixth contested tax makes row (v) a gap", () => {
    const contest: Form1118ContestedTax = {
      relationBackYearEnd: "12/31/2023",
      payorName: "Payor",
      referenceId: "202312GM0001",
      country: "GM",
      provisionalCredit: 1_000,
      resolved: false,
    };
    const slots = contestRows(Array.from({ length: 6 }, () => contest));
    expect(slots).toHaveLength(5);
    expect(isGap(slots[4])).toBe(true);
    expect(isGap(slots[3])).toBe(false);
  });
});

describe("Part V: which contests it reports (irs-1118-inst-2025::sec::election-to-claim-a-provisional-credit-for::b01)", () => {
  const contest: Form1118ContestedTax = {
    relationBackYearEnd: "12/31/2023",
    payorName: "Payor",
    referenceId: "202312GM0001",
    country: "GM",
    provisionalCredit: 1_000,
    resolved: false,
  };

  it("an earlier year's open contest, and one resolved in 2025", () => {
    expect(reportsContest(contest, 2025)).toBe(true);
    expect(reportsContest({ ...contest, resolved: true, dateResolved: "03/01/2025" }, 2025)).toBe(
      true,
    );
  });

  it("not a contest of 2025 (this year's Form 7204), nor one resolved before 2025", () => {
    expect(reportsContest({ ...contest, relationBackYearEnd: "12/31/2025" }, 2025)).toBe(false);
    expect(reportsContest({ ...contest, resolved: true, dateResolved: "11/30/2024" }, 2025)).toBe(
      false,
    );
  });

  it("1118-schedule-l-F4: compares against filer fiscalYear beginning rather than calendar year", () => {
    const fiscalYear = { beginning: "2025-07-01", ending: "2026-06-30" };
    // Prior fiscal year ending 06/30/2025 (< 2025-07-01) is reportable while ongoing
    expect(
      reportsContest({ ...contest, relationBackYearEnd: "06/30/2025" }, 2025, fiscalYear),
    ).toBe(true);
    // Current fiscal year ending 06/30/2026 (>= 2025-07-01) belongs on Form 7204, not Part V
    expect(
      reportsContest({ ...contest, relationBackYearEnd: "06/30/2026" }, 2025, fiscalYear),
    ).toBe(false);
    // Resolved 04/15/2025 (during prior fiscal year, < 2025-07-01) is NOT re-reported in 2025
    expect(
      reportsContest(
        {
          ...contest,
          relationBackYearEnd: "06/30/2024",
          resolved: true,
          dateResolved: "04/15/2025",
        },
        2025,
        fiscalYear,
      ),
    ).toBe(false);
    // Resolved 09/15/2025 (during current fiscal year, >= 2025-07-01) IS reported
    expect(
      reportsContest(
        {
          ...contest,
          relationBackYearEnd: "06/30/2024",
          resolved: true,
          dateResolved: "09/15/2025",
        },
        2025,
        fiscalYear,
      ),
    ).toBe(true);
  });

  it("columns 8 to 10 print only for a resolved contest, and an amount of 0 is blank", () => {
    const [open, done] = contestRows([
      { ...contest, taxRefunded: 500 },
      {
        ...contest,
        resolved: true,
        dateResolved: "03/01/2025",
        taxRefunded: 500.4,
        additionalTaxPaid: 0,
      },
    ]) as ContestRow[];
    expect([open!.dateResolved, open!.taxRefunded]).toEqual([undefined, undefined]);
    expect([done!.dateResolved, done!.taxRefunded, done!.additionalTaxPaid]).toEqual([
      "03/01/2025",
      500,
      undefined,
    ]);
  });
});

describe("Part III", () => {
  it("column 2 adds the filer's own increases and takes off its decreases; a foreign corporation's change does not enter it", () => {
    const value: Form1118ScheduleLValue = {
      ...VALUE,
      redeterminations: [
        row({ amountInLocalCurrency: 3_000 }),
        row({ change: "decrease", amountInLocalCurrency: 1_200 }),
        row({ whoseTax: "foreign_corporation", amountInLocalCurrency: 9_000 }),
      ],
      earlierReturns: [
        {
          relationBackYearEnd: "12/31/2024",
          directTaxes: 50_000,
          creditClaimed: 0,
          usTaxLiability: 0,
        },
      ],
    };
    const [change] = changeRows(value, true) as ChangeRow[];
    expect(change!.directTaxes).toBe(51_800);
    expect(change!.foreignCorporationChanged).toBe(true);
    expect(redeterminedDirectTaxes(50_000.4, [3_000], [1_200])).toBe(51_800);
  });

  it("waits for the earlier return of the year", () => {
    const [change] = changeRows({ ...VALUE, redeterminations: [row({})] }, true) as ChangeRow[];
    expect(change!.directTaxes).toBeUndefined();
  });
});

describe("a filer that credits taxes when paid", () => {
  it("has Part I and the year's Part III column 2 as a gap for its own additional tax", () => {
    const value = { ...VALUE, redeterminations: [row({}), row({ change: "decrease" })] };
    const plan = scheduleLPlan(value, { header: HEADER, accrued: false, taxYear: 2025 });
    expect(plan.partI).toEqual(CASH_BASIS_GAP);
    expect((plan.changes[0] as ChangeRow).directTaxes).toEqual(CASH_BASIS_GAP);
    expect(isGap(plan.partII)).toBe(false);
  });

  it("not for a foreign corporation's additional tax", () => {
    const value = { ...VALUE, redeterminations: [row({ whoseTax: "foreign_corporation" })] };
    const plan = scheduleLPlan(value, { header: HEADER, accrued: false, taxYear: 2025 });
    expect(isGap(plan.partI)).toBe(false);
  });
});

describe("law-audit Class 1 fixes on Schedule L plan", () => {
  it("1118-schedule-l-F5: matches earlierReturns by full year-end date rather than 4-digit calendar year", () => {
    const value: Form1118ScheduleLValue = {
      ...VALUE,
      redeterminations: [row({ relationBackYearEnd: "12/31/2023", amountInLocalCurrency: 5_000 })],
      earlierReturns: [
        {
          relationBackYearEnd: "06/30/2023",
          directTaxes: 10_000,
          creditClaimed: 5_000,
          usTaxLiability: 100_000,
        },
        {
          relationBackYearEnd: "12/31/2023",
          directTaxes: 80_000,
          creditClaimed: 40_000,
          usTaxLiability: 400_000,
        },
      ],
    };
    const [change] = changeRows(value, true) as ChangeRow[];
    expect(change!.original?.directTaxes).toBe(80_000);
    expect(change!.directTaxes).toBe(85_000);
  });

  it("1118-schedule-l-F3: Part IV includes other affected tax years sorted descending and gates >2 combined years", () => {
    const value: Form1118ScheduleLValue = {
      ...VALUE,
      redeterminations: [row({ relationBackYearEnd: "12/31/2022" })],
      earlierReturns: [
        {
          relationBackYearEnd: "12/31/2022",
          directTaxes: 50_000,
          creditClaimed: 50_000,
          usTaxLiability: 150_000,
        },
        // Extra carryover-affected year not in redeterminations
        {
          relationBackYearEnd: "12/31/2024",
          directTaxes: 0,
          creditClaimed: 0,
          usTaxLiability: 200_000,
        },
      ],
    };
    const plan = scheduleLPlan(value, { header: HEADER, accrued: true, taxYear: 2025 });
    expect(plan.changes).toHaveLength(1);
    expect(plan.partIV).toEqual([
      { yearEnd: "12/31/2024", usTaxLiability: 200_000 },
      { yearEnd: "12/31/2022", usTaxLiability: 150_000 },
    ]);

    // Adding a third affected year produces an expansion gap on Part IV row 2 while Part III still fits
    const withThree = scheduleLPlan(
      {
        ...value,
        otherAffectedYears: [{ yearEnd: "12/31/2023", usTaxLiability: 175_000 }],
      },
      { header: HEADER, accrued: true, taxYear: 2025 },
    );
    expect(withThree.changes).toHaveLength(1);
    expect(isGap(withThree.partIV[0])).toBe(false);
    expect(isGap(withThree.partIV[1])).toBe(true);
  });
});
