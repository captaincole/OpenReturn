/*
 * Limit tests of Form 1118's arithmetic that need no source: totals equal
 * their parts, the credit never exceeds either limit and is never below 0,
 * and each edge of the ratio rules.
 */

import { describe, expect, it } from "vitest";
import type { Form1118FilerValue, Form1118ProductLine } from "../../../../src/facts/index.js";
import { scheduleDLines } from "../../../../src/federal/1118/deemedPaid.js";
import {
  decimalText,
  limitationFraction,
  ratioText,
  threePlaceRatio,
} from "../../../../src/federal/1118/lines.js";
import { scheduleALine, scheduleATotals } from "../../../../src/federal/1118/scheduleA.js";
import { partIILines, partILine, partITotals } from "../../../../src/federal/1118/scheduleB.js";
import { researchLines } from "../../../../src/federal/1118/scheduleHResearch.js";

const FILER: Form1118FilerValue = {
  name: "Test Corp",
  identifyingNumber: "00-0000001",
  method: "paid",
  taxableIncome: 1_000_000,
  usIncomeTax: 210_000,
};

const partII = (taxesPaid: number, foreignIncome: number, filer = FILER) =>
  partIILines(
    {},
    {
      taxesPaid,
      deemedPaid: undefined,
      reductions: undefined,
      foreignIncome,
      section245AExpenses: undefined,
    },
    filer,
  );

describe("Part II line 14: the smaller of line 6 and line 13, never below 0", () => {
  it("taxes under the limit: the credit is the taxes", () => {
    const lines = partII(10_000, 200_000);
    expect(lines["9"]).toBe("0.2000000");
    expect(lines["13"]).toBe(42_000);
    expect(lines["14"]).toBe(10_000);
  });

  it("taxes over the limit: the credit is the limit", () => {
    expect(partII(90_000, 200_000)["14"]).toBe(42_000);
  });

  it("line 7 above line 8c: the fraction is 1", () => {
    const lines = partII(500_000, 1_500_000);
    expect(lines["9"]).toBe("1");
    expect(lines["11"]).toBe(210_000);
  });

  it("a foreign loss on line 7: the fraction is 0 and the credit 0", () => {
    const lines = partII(10_000, -50_000);
    expect(lines["9"]).toBe("0");
    expect(lines["14"]).toBe(0);
  });

  it("reductions above the taxes: line 6 is negative, line 14 is 0", () => {
    const lines = partIILines(
      {},
      {
        taxesPaid: 1_000,
        deemedPaid: undefined,
        reductions: 5_000,
        foreignIncome: 100_000,
        section245AExpenses: undefined,
      },
      FILER,
    );
    expect(lines["6"]).toBe(-4_000);
    expect(lines["14"]).toBe(0);
  });

  it("line 8b takes the Schedule H section 245A expenses as a negative amount", () => {
    const lines = partIILines(
      {},
      {
        taxesPaid: 0,
        deemedPaid: 0,
        reductions: undefined,
        foreignIncome: 0,
        section245AExpenses: 25_000,
      },
      { ...FILER, taxableIncomeAdjustments: 10_000 },
    );
    expect(lines["8b"]).toBe(-15_000);
    expect(lines["8c"]).toBe(1_015_000);
  });
});

describe("the ratio rules", () => {
  it("three places, the half up (DECISION 1118-1)", () => {
    expect(threePlaceRatio(2, 3)).toBe(0.667);
    expect(threePlaceRatio(1, 8)).toBe(0.125);
    expect(ratioText(threePlaceRatio(1, 1))).toBe("1.000");
  });

  it("a divisor of 0 leaves the ratio blank", () => {
    expect(threePlaceRatio(5, 0)).toBeUndefined();
  });

  it("line 9 takes as many places as line 8c has digits", () => {
    expect(limitationFraction(1, 9)).toEqual({ value: 0.1, places: 1 });
    expect(limitationFraction(12_345, 1_234_567).places).toBe(7);
    expect(decimalText(0.0012345, 7)).toBe("0.0012345");
  });
});

describe("Schedule A totals equal their lines", () => {
  const lines = [
    scheduleALine({ dividends: 100, deductions: { other: 30 } }, 20),
    scheduleALine({ sales: 500, deductions: { sales: 200 } }, undefined),
  ];
  const totals = scheduleATotals(lines, 40, 10);

  it("column 12 adds 3(a) to 11; 13(k) adds 13(a) to 13(j); 16 adds 13(k), 14 and 15", () => {
    expect(lines[0]["12"]).toBe(120);
    expect(totals["12"]).toBe(620);
    expect(totals["13k"]).toBe(230);
    expect(totals["16"]).toBe(280);
  });

  it("column 17: the lines' column 17 less columns 14 and 15 equals column 12 less 16", () => {
    expect(totals["17"]).toBe(340);
    expect(totals["17"]).toBe((totals["12"] as number) - (totals["16"] as number));
  });

  it("a RIC line reports only column 17, and the total carries it (DECISION 1118-4)", () => {
    const ric = scheduleALine({ aggregateCode: "RIC", netIncome: 75 }, undefined);
    expect([ric["12"], ric["16"], ric["17"]]).toEqual([undefined, undefined, 75]);
    expect(scheduleATotals([...lines, ric], 40, 10)["17"]).toBe(415);
  });

  it("a high-tax kick-out line out of passive is negative in column 17", () => {
    const kickout = scheduleALine({ aggregateCode: "HTKO", netIncome: -60 }, undefined);
    expect(kickout["17"]).toBe(-60);
  });
});

describe("Schedule B, Part I", () => {
  const linked = { ptepWithholding: 300, ptepGroup: "965a", deemedPaid: 1_000 };

  it("column 2(j) adds 2(a) to 2(i), with 2(b)(1); the totals line adds the lines", () => {
    const line = partILine({ dividends: 50, sales: 70, datePaid: "2025-06-30" }, "paid", linked);
    expect(line["2j"]).toBe(420);
    expect(line.date_paid).toBe("06/30/2025");
    expect(partITotals([line, line])).toMatchObject({ "2j": 840, "3": 2_000 });
  });

  it("the paid method prints no date accrued", () => {
    const line = partILine({ datePaid: "2025-06-30", dateAccrued: "2025-12-31" }, "paid", linked);
    expect(line.date_accrued).toBeUndefined();
  });
});

describe("Schedule D", () => {
  it("the inclusion percentage uses the column 5 total; column 4 is 80% of column 3", () => {
    const lines = scheduleDLines({
      corporations: [
        { ...cfc("A"), proRataTestedIncome: 600, testedIncome: 600, testedForeignIncomeTaxes: 120 },
        { ...cfc("B"), proRataTestedIncome: 400, testedIncome: 800, testedForeignIncomeTaxes: 80 },
      ],
      inclusions: [500],
    });
    expect(lines.partITotals).toEqual({ "5": 1_000, "9": 160 });
    expect(lines.partII[0]).toEqual({ "1": 500, "2": "0.500", "3": 80, "4": 64 });
    expect(lines.deemedPaid).toBe(64);
    expect(lines.grossUp).toBe(80);
  });
});

function cfc(name: string) {
  return { name, identifyingNumber: name, taxYearEnd: "202512", country: "OC", currency: "USD" };
}

const pair = (gii: number, receipts: number) => ({
  grossIntangibleIncome: gii,
  grossReceipts: receipts,
});
const parties = (receipts: number) => ({
  taxpayer: pair(0, receipts),
  controlled: pair(0, 0),
  uncontrolled: pair(0, 0),
});

const product = (performedMostly: Form1118ProductLine["performedMostly"]): Form1118ProductLine => ({
  sicCode: "1000",
  worldwide: { grossIntangibleIncome: 0, grossReceipts: 1_000, researchDeductions: 100 },
  performedMostly,
  usSource: parties(600),
  byGrouping: [parties(300), parties(100)],
});

describe("Schedule H, Part I: the 50% exclusive apportionment (::line-1-3::b01)", () => {
  const groupings = [{ code: "GEN" }, { code: "PAS" }];

  it("mostly in the United States: 50% on line 2a, the rest by gross receipts", () => {
    const { cells } = researchLines([product("united_states")], groupings);
    expect(cells["7.sched_h_part1.2a_col_a_iii"]).toBe(50);
    expect(cells["7.sched_h_part1.3_col_a_iii"]).toBe(50);
    expect(cells["7.sched_h_part1.4d_col_a_iii"]).toBe(30);
    expect(cells["8.sched_h_part1.6a5_col_a_iii"]).toBe(15);
  });

  it("mostly abroad: line 2b goes to the categories by their foreign gross receipts", () => {
    const { cells, byGrouping } = researchLines([product("abroad")], groupings);
    expect(cells["7.sched_h_part1.2b_col_a_iii"]).toBe(50);
    expect(cells["8.sched_h_part1.6a6_col_a_iii"]).toBe(38);
    expect(cells["8.sched_h_part1.6b6_col_a_iii"]).toBe(13);
    expect(byGrouping).toEqual([53, 18]);
  });

  it("neither: no exclusive apportionment; all of line 1 is on line 3", () => {
    const { cells } = researchLines([product("neither")], groupings);
    expect(cells["7.sched_h_part1.3_col_a_iii"]).toBe(100);
    expect(cells["7.sched_h_part1.2a_col_a_iii"]).toBeUndefined();
  });
});
