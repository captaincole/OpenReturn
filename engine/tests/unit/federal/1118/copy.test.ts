/*
 * Which Schedule A line takes a foreign corporation's deemed paid taxes when
 * two lines carry its identifying number. Each Schedule C amount goes on "the
 * line in Schedule B, Part I, that corresponds with the identifying number"
 * (irs-1118-face-2025::sec::face-part-iii::b02): one line, never two.
 */

import { describe, expect, it } from "vitest";
import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleCRow,
  Form1118ScheduleEDistribution,
} from "../../../../src/facts/index.js";
import { copyFigures } from "../../../../src/federal/1118/copy.js";

const FILER: Form1118FilerValue = {
  name: "Test Corp",
  identifyingNumber: "00-0000001",
  method: "paid",
  taxableIncome: 1_000_000,
  usIncomeTax: 210_000,
};

const CFC = { name: "CFC", identifyingNumber: "100", taxYearEnd: "202512", country: "OC" };
const SCHEDULE_C: Form1118ScheduleCRow = {
  ...CFC,
  currency: "USD",
  subpartFGroup: "FPHCI",
  netIncome: 100_000,
  eligibleTaxes: 20_000,
  inclusion: 100_000,
};
const DISTRIBUTION: Form1118ScheduleEDistribution = {
  ...CFC,
  currency: "USD",
  ptepGroup: "959c1",
  annualAccount: "2023",
  groupPtep: 50_000,
  groupTaxes: 5_000,
  distribution: 50_000,
};

/* Line A: the CFC's subpart F inclusion. Line B: a section 988 gain of the same CFC. */
const passive = (extra: Partial<Form1118CategoryValue> = {}): Form1118CategoryValue => ({
  code: "PAS",
  rows: [
    { identifyingNumber: "100", country: "OC", inclusions: 100_000 },
    { identifyingNumber: "100", country: "OC", currencyGain: 5_000, currencyGainCode: "988" },
  ],
  scheduleC: [SCHEDULE_C],
  ...extra,
});

const figures = (category: Form1118CategoryValue) =>
  copyFigures("passive", category, FILER, {
    apportioned: undefined,
    section245AExpenses: undefined,
  });

describe("two Schedule A lines with one identifying number", () => {
  it("Schedule C goes once, on the line with the inclusion: column 3(b), column 3 and line 2", () => {
    const { cells, gap, line14 } = figures(passive());
    expect(gap).toBeUndefined();
    expect(cells["0.sched_a.a_col_3b"]).toBe(20_000);
    expect(cells["0.sched_a.b_col_3b"]).toBeUndefined();
    expect(cells["0.sched_a.total_col_3b"]).toBe(20_000);
    expect(cells["1.sched_b_part1.a_col_3"]).toBe(20_000);
    expect(cells["1.sched_b_part1.b_col_3"]).toBeUndefined();
    expect(cells["1.sched_b_part2.2_total_taxes_deemed_paid"]).toBe(20_000);
    // Line 7 125,000 over 1,000,000 times 210,000 is 26,250; the taxes of 20,000 are smaller.
    expect(cells["1.sched_b_part2.7_schedule_j_or_a_income"]).toBe(125_000);
    expect(line14).toBe(20_000);
  });

  it("neither line has an inclusion: the copy is unsupported", () => {
    const category = passive();
    const rows = category.rows.map((row) => ({ ...row, inclusions: undefined }));
    const { gap } = figures({ ...category, rows });
    expect(gap).toMatch(/Two Schedule A lines/);
  });

  it("a Schedule E distribution of that corporation: the copy is unsupported", () => {
    const { gap } = figures(passive({ scheduleE: { distributions: [DISTRIBUTION] } }));
    expect(gap).toMatch(/Two Schedule A lines/);
  });

  it("two 951A lines with a Schedule D tax deemed paid: the copy is unsupported", () => {
    const { gap } = figures({
      code: "951A",
      rows: [
        { aggregateCode: "951A", inclusions: 500_000 },
        { aggregateCode: "951A", inclusions: 500_000 },
      ],
      scheduleD: {
        corporations: [
          {
            ...CFC,
            currency: "USD",
            proRataTestedIncome: 1_000_000,
            testedIncome: 1_000_000,
            testedForeignIncomeTaxes: 100_000,
          },
        ],
        inclusions: [1_000_000],
      },
    });
    expect(gap).toMatch(/more than one line with code 951A/);
  });
});
