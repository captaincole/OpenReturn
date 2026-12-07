/*
 * Schedule R (Form 5471)'s pure rules: the rows of each distribution, the
 * columns (c) and (d), the date format, the pages, and the totals Schedule J
 * and Schedule P read.
 */

import { describe, expect, it } from "vitest";
import type {
  ForeignCorporationDistribution,
  ForeignCorporationDistributionTreatment,
} from "../../../../src/facts/index.js";
import { FOREIGN_CORPORATION_DISTRIBUTION_TREATMENTS } from "../../../../src/facts/index.js";
import {
  completesScheduleR,
  distributionAmount,
  distributionFormOf,
  distributionRows,
  earningsAndProfitsDistributed,
  ptepDistributed,
  ROWS_PER_PAGE,
  scheduleRDate,
  scheduleRPages,
  scheduleRRows,
  unsettledRow,
  ZERO_ROW,
} from "../../../../src/federal/5471-schedule-r/lines.js";

const cash = (
  money: number,
  parts: ForeignCorporationDistribution["parts"],
): ForeignCorporationDistribution => ({ date: "2025-06-30", money, parts });

const part = (treatment: ForeignCorporationDistributionTreatment, amount: number) => ({
  treatment,
  amount,
});

describe("the instructions' example (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b02)", () => {
  // "a cash distribution of $100 that is a nontaxable distribution of PTEP under section 959(a) of $30, ..."
  const example = cash(100, [
    part("ptep_section_959a", 30),
    part("dividend_section_245a", 15),
    part("dividend_section_301c1", 25),
    part("basis_section_301c2", 10),
    part("gain_section_301c3", 20),
  ]);
  const rows = distributionRows(example);

  it("is reported on five rows", () => {
    expect(rows).toHaveLength(5);
    expect(rows.map((row) => row.amount)).toEqual([30, 15, 25, 10, 20]);
  });

  it("puts only the parts out of E&P in column (d) (::b03)", () => {
    expect(rows.map((row) => row.earningsAndProfits)).toEqual([30, 15, 25, 0, 0]);
    expect(earningsAndProfitsDistributed(rows)).toBe(70);
    expect(ptepDistributed(rows)).toBe(30);
  });

  it("describes each row as the instructions do: cash or noncash, taxable or not, the code section (::b01)", () => {
    expect(rows[0]?.description).toBe("Nontaxable cash distribution of PTEP under section 959(a)");
    expect(rows[1]?.description).toBe(
      "Taxable cash dividend eligible for a dividends received deduction under section 245A",
    );
    expect(rows[2]?.description).toBe("Taxable cash dividend under section 301(c)(1)");
    expect(rows[3]?.description).toBe(
      "Nontaxable cash distribution applied against basis under section 301(c)(2)",
    );
    expect(rows[4]?.description).toBe(
      "Taxable cash distribution treated as gain from the sale or exchange of property under section 301(c)(3)",
    );
  });

  it("enters June 30, 2025 as 06-30-2025 (::b02)", () => {
    expect(rows[0]?.date).toBe("06-30-2025");
    expect(scheduleRDate("2025-06-30")).toBe("06-30-2025");
    expect(scheduleRDate("06/30/2025")).toBeUndefined();
  });

  it("adds the parts to the distribution, so no part is flagged", () => {
    expect(rows.every((row) => row.partsDifference === undefined)).toBe(true);
  });
});

describe("column (c): money plus FMV, less liabilities, not below zero (::b02, ::b03)", () => {
  const property = [{ description: "Delivery van", fairMarketValue: 30000, taxBasis: 12000 }];

  it("adds the money and the property's FMV, less the liabilities", () => {
    expect(distributionAmount({ ...cash(5000, []), property, liabilities: 8000 })).toBe(27000);
  });

  it("never goes below zero", () => {
    expect(distributionAmount({ ...cash(0, []), property, liabilities: 45000 })).toBe(0);
  });

  it("names the form of payment", () => {
    expect(distributionFormOf(cash(100, []))).toBe("cash");
    expect(distributionFormOf({ ...cash(0, []), property })).toBe("noncash");
    expect(distributionFormOf({ ...cash(100, []), property })).toBe("cash and noncash");
  });

  it("marks a row of a noncash distribution, which needs the attached statement", () => {
    const rows = distributionRows({
      ...cash(0, [part("dividend_section_301c1", 27000)]),
      property,
      liabilities: 3000,
    });
    expect(rows[0]?.noncash).toBe(true);
    expect(rows[0]?.description).toBe("Taxable noncash dividend under section 301(c)(1)");
    expect(rows[0]?.partsDifference).toBeUndefined();
  });

  it("flags parts that do not add up to the distribution", () => {
    const rows = distributionRows(cash(100, [part("ptep_section_959a", 60)]));
    expect(rows[0]?.partsDifference).toEqual({ parts: 60, distribution: 100 });
  });

  it("keeps a distribution stated with no parts as one flagged row, never a zero row", () => {
    const rows = scheduleRRows({ distributions: [cash(50000, [])] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ date: "06-30-2025", amount: 50000, description: undefined });
    expect(rows[0]?.partsDifference).toEqual({ parts: 0, distribution: 50000 });
    expect(unsettledRow(rows)).toBe(rows[0]);
  });

  it("drops a cash distribution of 0 with no parts", () => {
    expect(scheduleRRows({ distributions: [cash(0, [])] })).toEqual([ZERO_ROW]);
  });

  it("keeps a noncash distribution floored to 0 by liabilities with empty parts so the noncash guard still fires", () => {
    const rows = scheduleRRows({
      distributions: [{ ...cash(0, []), property, liabilities: 45000 }],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      treatment: undefined,
      description: undefined,
      date: "06-30-2025",
      amount: 0,
      earningsAndProfits: 0,
      noncash: true,
    });
    expect(unsettledRow(rows)).toBeUndefined();
  });
});

describe("limits", () => {
  it("column (d) is never more than column (c), for every code section", () => {
    for (const treatment of FOREIGN_CORPORATION_DISTRIBUTION_TREATMENTS) {
      const [row] = distributionRows(cash(1234, [part(treatment, 1234)]));
      expect(row!.earningsAndProfits).toBeLessThanOrEqual(row!.amount);
      expect([0, row!.amount]).toContain(row!.earningsAndProfits);
    }
  });

  it("rounds each part to whole units, half up (AGENTS.md, whole-dollar rounding)", () => {
    const [row] = distributionRows(cash(1000.5, [part("ptep_section_959a", 1000.5)]));
    expect(row?.amount).toBe(1001);
    expect(row?.earningsAndProfits).toBe(1001);
  });

  it("takes another code section's words and E&P answer as stated and counts PTEP other rows in ptepDistributed", () => {
    const rows = distributionRows(
      cash(500, [
        {
          treatment: "other",
          amount: 500,
          description: "Nontaxable cash distribution of PTEP under section 959(b)",
          fromEarningsAndProfits: true,
        },
      ]),
    );
    expect(rows[0]?.description).toBe("Nontaxable cash distribution of PTEP under section 959(b)");
    expect(rows[0]?.earningsAndProfits).toBe(500);
    expect(ptepDistributed(rows)).toBe(500);
  });
});

describe("rows and pages", () => {
  it("files one zero row with no distribution (irs-5471-inst-2025::sec::who-must-file::b01)", () => {
    expect(scheduleRRows({ distributions: [] })).toEqual([ZERO_ROW]);
    expect(ZERO_ROW.amount).toBe(0);
    expect(ZERO_ROW.earningsAndProfits).toBe(0);
  });

  it("keeps the distributions' order", () => {
    const rows = scheduleRRows({
      distributions: [
        { ...cash(10, [part("ptep_section_959a", 10)]), date: "2025-01-15" },
        { ...cash(20, [part("dividend_section_301c1", 20)]), date: "2025-02-15" },
      ],
    });
    expect(rows.map((row) => row.date)).toEqual(["01-15-2025", "02-15-2025"]);
  });

  it("fills 24 rows a page and puts the rest on another page (::specific-instructions::b01)", () => {
    const rows = Array.from({ length: ROWS_PER_PAGE + 1 }, () => ZERO_ROW);
    expect(scheduleRPages(rows).map((page) => page.length)).toEqual([24, 1]);
    expect(scheduleRPages(rows.slice(0, ROWS_PER_PAGE))).toHaveLength(1);
    expect(scheduleRPages([])).toEqual([[]]);
  });
});

describe("who completes it (the chart, irs-5471-inst-2025::sec::schedule-a::b01)", () => {
  it("is Categories 4 and 5a only", () => {
    expect(completesScheduleR(["4"])).toBe(true);
    expect(completesScheduleR(["5a"])).toBe(true);
    for (const category of ["1a", "1b", "1c", "2", "3", "5b", "5c"] as const) {
      expect(completesScheduleR([category])).toBe(false);
    }
  });
});
