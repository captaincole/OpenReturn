/*
 * Schedule P (Form 8865) arithmetic and text: the percent columns, the
 * conversion of a foreign fair market value, the rows that fit the face, and
 * the Part IV lines. No published example fills the schedule with numbers
 * (.scratch evidence): these are stated-rule and limit tests.
 */

import { describe, expect, it } from "vitest";
import type {
  ForeignPartnershipSchedulePFactValue,
  SchedulePDisposition,
} from "../../../../src/facts/index.js";
import {
  PART_IV_LINES,
  ROWS_PER_PART,
  SEE_BELOW,
  fairMarketValueInDollars,
  noteLine,
  partIVLines,
  percentText,
  printedRows,
  schedulePPrinted,
} from "../../../../src/federal/8865-schedule-p/lines.js";

const event = {
  date: "06/16/2025",
  fairMarketValue: 50000,
  basis: 41000.4,
  percentBefore: 8,
  percentAfter: 12,
};

const disposition = (extra: Partial<SchedulePDisposition> = {}): SchedulePDisposition => ({
  ...event,
  to: { name: "Ines Larrow", address: "12 Quay Road, Cork, Ireland" },
  percentBefore: 12,
  percentAfter: 2,
  section751Statement: false,
  ...extra,
});

describe("columns (e) and (f) (irs-8865-inst-2025::sec::part-i-5::b03)", () => {
  it("one percentage prints with its sign", () => {
    expect(percentText(15)).toBe("15%");
    expect(percentText(12.5)).toBe("12.5%");
    expect(percentText(0)).toBe("0%");
  });

  it("four equal parts print as one percentage", () => {
    expect(percentText({ capital: 20, profits: 20, losses: 20, deductions: 20 })).toBe("20%");
  });

  it("parts that differ print 'See Below' and a Part IV line", () => {
    const after = { capital: 20, profits: 20, losses: 30, deductions: 30 };
    expect(percentText(after)).toBe(SEE_BELOW);
    const lines = partIVLines(
      {},
      { acquisitions: [{ ...event, percentAfter: after }], dispositions: [], changes: [] },
    );
    expect(lines).toEqual([
      "Part I, row 1, column (f): capital 20%, profits 20%, losses 30%, deductions 30%",
    ]);
  });
});

describe("column (c), the fair market value (part-i-5::b02, decision 8865-schedule-p-1)", () => {
  it("a value in dollars rounds to the dollar", () => {
    expect(fairMarketValueInDollars({ ...event, fairMarketValue: 50000.5 })).toEqual({
      dollars: 50001,
    });
    expect(fairMarketValueInDollars({ ...event, currency: "USD" })).toEqual({ dollars: 50000 });
  });

  it("a value in euros converts at the H.10 rate of its date, not the yearly average, and returns rate details (8865-schedule-p-F9)", () => {
    // H.10, 2025-02-10: 1.0312 dollars for one euro; 96,000 x 1.0312 = 98,995.20.
    const converted = fairMarketValueInDollars({
      ...event,
      date: "02/10/2025",
      fairMarketValue: 96000,
      currency: "EUR",
    });
    expect(converted).toEqual({
      dollars: 98995,
      rate: {
        currency: "EUR",
        printed: "1.0312",
        day: "2025-02-10",
        source: "Federal Reserve H.10, 2025-02-10",
      },
    });
    // The 2025 yearly average (0.886) would give 108,352.
    expect(converted).not.toMatchObject({ dollars: 108352 });
  });

  it("emits a Part IV exchange-rate line for every translated foreign-currency row (8865-schedule-p-F9)", () => {
    const printed = schedulePPrinted({
      acquisitions: [
        {
          date: "02/10/2025",
          fairMarketValue: 96000,
          currency: "EUR",
          basis: 98995,
          percentBefore: 0,
          percentAfter: 12,
        },
      ],
    });
    expect(printed.part4.rows).toEqual([
      "Part I, row 1, column (c): converted from EUR at 1.0312 (Federal Reserve H.10, 2025-02-10)",
    ]);
  });

  it("a date that is not MM/DD/YYYY, or a currency with no rate, is a gap", () => {
    expect(
      fairMarketValueInDollars({ ...event, date: "2025-02-10", currency: "EUR" }),
    ).toHaveProperty("gap");
    expect(fairMarketValueInDollars({ ...event, currency: "MYR" })).toHaveProperty("gap");
  });

  it("the basis is in dollars and rounds to the dollar", () => {
    const printed = schedulePPrinted({
      changes: [{ ...event, percentBefore: 12, percentAfter: 25, description: "Admission" }],
    });
    expect(printed.part3.rows[0]?.d).toBe(41000);
    expect(printed.part3.rows[0]?.rowGap).toBeUndefined();
  });

  it("allows blank column (a) for non-transferor acquisitions and non-withdrawal proportional decreases, and guards 10%-crossing Part III changes (8865-schedule-p-F2)", () => {
    const printed = schedulePPrinted({
      acquisitions: [{ ...event, percentBefore: 8, percentAfter: 15 }],
      dispositions: [
        disposition({ to: undefined, withdrawal: false, percentBefore: 15, percentAfter: 8 }),
      ],
      changes: [
        { ...event, percentBefore: 8, percentAfter: 15, description: "Partner withdrew" },
        { ...event, percentBefore: 15, percentAfter: 8, description: "New partner admitted" },
      ],
    });
    expect(printed.part1.rows[0]?.a).toBeUndefined();
    expect(printed.part2.rows[0]?.a).toBeUndefined();
    expect(printed.part3.rows[0]?.rowGap).toBeDefined();
    expect(printed.part3.rows[1]?.rowGap).toBeDefined();
  });
});

describe("rows beyond the face (specific-instructions::b01: attach a statement)", () => {
  it("rows that fit all print", () => {
    expect(printedRows([1, 2, 3], ROWS_PER_PART, "Part I")).toEqual({ rows: [1, 2, 3] });
  });

  it("one row more prints the first two and names the gap on the last row", () => {
    const table = printedRows([1, 2, 3, 4], ROWS_PER_PART, "Part I");
    expect(table.rows).toEqual([1, 2]);
    expect(table.overflowGap).toContain("4 rows");
  });

  it("Part IV keeps nine lines and names the gap on the tenth when more are needed", () => {
    const notes = Array.from({ length: 11 }, (_, index) => ({
      part: "I" as const,
      text: `note ${index + 1}`,
    }));
    const printed = schedulePPrinted({ notes });
    expect(printed.part4.rows).toHaveLength(PART_IV_LINES - 1);
    expect(printed.part4.overflowGap).toContain("Part IV");
  });

  it("a Part IV line is written only for a row that prints", () => {
    const rows = Array.from({ length: 4 }, () => disposition({ gainOrLoss: 100 }));
    const printed = schedulePPrinted({ dispositions: rows });
    expect(printed.part4.rows.filter((line) => line.includes("gain"))).toHaveLength(2);
  });
});

describe("Part II details in Part IV (part-ii-5::b01, ::b02)", () => {
  const linesOf = (row: SchedulePDisposition) =>
    partIVLines({}, { acquisitions: [], dispositions: [row], changes: [] });

  it("a recognized gain states its amount, then the section 1.751-1(a)(3) answer", () => {
    expect(linesOf(disposition({ gainOrLoss: 45000.4, section751Statement: true }))).toEqual([
      "Part II, row 1, column (c): gain recognized $45,000 (section 741)",
      "Part II, row 1: a statement under Regulations section 1.751-1(a)(3) is required",
    ]);
  });

  it("a recognized loss states its amount without a sign", () => {
    expect(linesOf(disposition({ gainOrLoss: -4200 }))[0]).toBe(
      "Part II, row 1, column (c): loss recognized $4,200 (section 741)",
    );
  });

  it("no gain or loss recognized writes no gain line: a stated 0 is the same as no answer", () => {
    const statementOnly = [
      "Part II, row 1: a statement under Regulations section 1.751-1(a)(3) is not required",
    ];
    expect(linesOf(disposition({ gainOrLoss: 0 }))).toEqual(statementOnly);
    expect(linesOf(disposition({ gainOrLoss: 0.4 }))).toEqual(statementOnly);
    expect(linesOf(disposition())).toEqual([
      "Part II, row 1: a statement under Regulations section 1.751-1(a)(3) is not required",
    ]);
  });

  it("a withdrawal leaves column (a) blank", () => {
    const printed = schedulePPrinted({
      dispositions: [disposition({ to: undefined, withdrawal: true })],
    });
    expect(printed.part2.rows[0]?.a).toBeUndefined();
    expect(schedulePPrinted({ dispositions: [disposition()] }).part2.rows[0]?.a).toBe(
      "Ines Larrow, 12 Quay Road, Cork, Ireland",
    );
  });
});

describe("Part IV order and notes (part-iv-3::b01)", () => {
  it("a note names its part, row and column", () => {
    expect(noteLine({ part: "III", row: 2, column: "c", text: "appraised" })).toBe(
      "Part III, row 2, column (c): appraised",
    );
    expect(noteLine({ part: "I", text: "series of purchases" })).toBe(
      "Part I: series of purchases",
    );
  });

  it("lines run part by part: rows, then the filer's notes", () => {
    const answers: ForeignPartnershipSchedulePFactValue = {
      changes: [
        {
          ...event,
          description: "Admission",
          percentBefore: { capital: 30, profits: 30, losses: 40, deductions: 40 },
        },
      ],
      dispositions: [disposition()],
      notes: [
        { part: "III", text: "third" },
        { part: "I", text: "first" },
      ],
    };
    const lines = schedulePPrinted(answers).part4.rows;
    expect(lines).toEqual([
      "Part I: first",
      "Part II, row 1: a statement under Regulations section 1.751-1(a)(3) is not required",
      "Part III, row 1, column (e): capital 30%, profits 30%, losses 40%, deductions 40%",
      "Part III: third",
    ]);
  });
});
