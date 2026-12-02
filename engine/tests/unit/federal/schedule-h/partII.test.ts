/*
 * Source: 2025 Instructions for Schedule H (irs-1040sh-inst-2025), Part II and
 * the line 23 worksheets. The instructions print no worked example with numbers;
 * each rate, limit and table value they print is a test here.
 */

import { describe, expect, it } from "vitest";
import type {
  HouseholdFutaEmployee,
  StateUnemploymentRow,
} from "../../../../src/federal/schedule-h/filingInfo.js";
import {
  creditReductionRate,
  futaWages,
  line10,
  line11,
  line17Row,
  sectionA,
  sectionB,
  sectionOf,
} from "../../../../src/federal/schedule-h/partII.js";
import {
  creditReductionRows,
  worksheet1,
  worksheet2Of,
} from "../../../../src/federal/schedule-h/worksheets.js";

const employee = (cashWages: number, familyMemberExempt = false): HouseholdFutaEmployee => ({
  employeeName: "Test Employee",
  cashWages,
  familyMemberExempt,
});

const account = (overrides: Partial<StateUnemploymentRow> = {}): StateUnemploymentRow => ({
  state: "TX",
  taxableWages: 7000,
  experienceRate: { rate: 0.027, from: "2025-01-01", to: "2025-12-31" },
  contributionsPaid: 189,
  ...overrides,
});

describe("Schedule H lines 15 and 20: FUTA wages (line-15::b01, part-ii::b01)", () => {
  it("takes only the first $7,000 of each employee's cash wages", () => {
    expect(futaWages([employee(30000), employee(7000), employee(6999)])).toBe(20999);
  });

  it("includes an employee paid less than $1,000", () => {
    expect(futaWages([employee(950)])).toBe(950);
  });

  it("leaves out a spouse, a child under 21 and a parent", () => {
    expect(futaWages([employee(12000, true), employee(4000)])).toBe(4000);
  });

  it("keeps cents while adding and rounds the total", () => {
    expect(futaWages([employee(1200.4), employee(800.3)])).toBe(2001);
  });
});

describe("Schedule H lines 10 to 12 (form face, lines-10-through-12::b01)", () => {
  it.each([
    ["one state, no credit reduction", [account()], true],
    ["one state with two rate periods", [account(), account({ taxableWages: 0 })], true],
    ["one credit reduction state (CA)", [account({ state: "CA" })], false],
    ["two states", [account(), account({ state: "NV" })], false],
    ["no state account", [], false],
  ] as const)("line 10: %s", (_, rows, expected) => {
    expect(line10(rows)).toBe(expected);
  });

  it("line 11: a contribution paid after April 15, 2026 makes it No", () => {
    expect(line11([account({ contributionsPaidLate: 40 })], true)).toBe(false);
    expect(line11([account()], true)).toBe(true);
    expect(line11([account()], undefined)).toBeUndefined();
  });

  it.each([
    [[true, true, true], "A"],
    [[true, false, undefined], "B"],
    [[true, true, undefined], undefined],
  ] as const)("answers %j: Section %s", (answers, expected) => {
    expect(sectionOf(answers)).toBe(expected);
  });
});

describe("Schedule H Section A (lines 13 to 16)", () => {
  it("line 16 is 0.6% of line 15 (line-16::b01): $7,000 gives $42", () => {
    expect(sectionA([account()], [employee(9000)])).toEqual({
      line13: "TX",
      line14: 189,
      line15: 7000,
      line16: 42,
    });
  });
});

describe("Schedule H line 17 columns (line-17::b01)", () => {
  it("a rate under 5.4%: every column; (e) 5.4% of (b), (f) (b) × (d), (g) = (e) − (f)", () => {
    expect(line17Row(account({ taxableWages: 9000 }))).toMatchObject({
      taxableWages: 9000,
      rate: 0.027,
      colE: 486,
      colF: 243,
      colG: 243,
      contributions: 189,
    });
  });

  it("a 0% rate: (f) is 0 and (g) is all of (e)", () => {
    const row = line17Row(
      account({ experienceRate: { rate: 0, from: "2025-01-01", to: "2025-12-31" } }),
    );
    expect([row.colE, row.colF, row.colG]).toEqual([378, 0, 378]);
  });

  it("a rate of 5.4% or higher: columns (c) and (d), not (e) to (g)", () => {
    const row = line17Row(
      account({ experienceRate: { rate: 0.062, from: "2025-01-01", to: "2025-12-31" } }),
    );
    expect(row.rate).toBe(0.062);
    expect([row.colE, row.colF, row.colG]).toEqual([undefined, undefined, undefined]);
  });

  it("no experience rate: only columns (a), (b) and (h)", () => {
    const row = line17Row(account({ experienceRate: undefined }));
    expect(row).toEqual({ state: "TX", taxableWages: 7000, contributions: 189 });
  });
});

describe("Schedule H Worksheet 1: credit for late contributions", () => {
  it("90% of the late contributions, up to the credit left (lines 1 to 8)", () => {
    expect(worksheet1(200, 378, 150)).toEqual({
      line1: 378,
      line2: 200,
      line3: 178,
      line4: 150,
      line5: 150,
      line6: 135,
      line7: 335,
      line8: 335,
    });
  });

  it("line 3 is 0 when line 19 is already more than line 22", () => {
    expect(worksheet1(500, 378, 150).line8).toBe(378);
  });
});

describe("Schedule H Worksheet 2: credit reduction states (b04)", () => {
  it("the 2025 rates: CA 0.012, VI 0.045, every other state 0", () => {
    expect([
      creditReductionRate("CA"),
      creditReductionRate("VI"),
      creditReductionRate("NY"),
    ]).toEqual([0.012, 0.045, 0]);
  });

  it("CA: $7,000 × 0.012 = $84; VI: $7,000 × 0.045 = $315", () => {
    const rows = creditReductionRows(
      [
        account({ state: "CA", futaWagesInState: 7000 }),
        account({ state: "VI", futaWagesInState: 7000 }),
      ],
      creditReductionRate,
    );
    expect(rows?.map((row) => row.creditReduction)).toEqual([84, 315]);
    expect(worksheet2Of(378, 14000, rows ?? [])).toMatchObject({ line4: 399, line5: 0 });
  });

  it("waits while a credit reduction state's FUTA wages are not stated", () => {
    expect(creditReductionRows([account({ state: "CA" })], creditReductionRate)).toBeUndefined();
  });
});

describe("Schedule H Section B (lines 17 to 24)", () => {
  it("California alone: the 1.2% reduction leaves 1.8% of $7,000, $126", () => {
    const lines = sectionB(
      [
        account({
          state: "CA",
          contributionsPaid: 238,
          futaWagesInState: 7000,
          experienceRate: { rate: 0.034, from: "2025-01-01", to: "2025-12-31" },
        }),
      ],
      [employee(24000)],
    );
    expect(lines).toMatchObject({
      line18g: 140,
      line18h: 238,
      line19: 378,
      line20: 7000,
      line21: 420,
      line22: 378,
      line23Box: true,
      line23: 294,
      line24: 126,
    });
  });

  it("no late contributions and no credit reduction state: line 23 is the smaller of 19 and 22", () => {
    const lines = sectionB(
      [account({ contributionsPaid: 100 }), account({ state: "NV", contributionsPaid: 50 })],
      [employee(7000)],
    );
    // Columns (g) 189 + 189, columns (h) 100 + 50.
    expect(lines.line19).toBe(528);
    expect([lines.line22, lines.line23, lines.line24, lines.line23Box]).toEqual([
      378,
      378,
      42,
      false,
    ]);
  });

  it("late contributions: line 23 is Worksheet 1 line 8 and the box is checked", () => {
    const lines = sectionB(
      [account({ experienceRate: undefined, contributionsPaid: 200, contributionsPaidLate: 150 })],
      [employee(7000)],
    );
    expect([lines.line19, lines.line23, lines.line24, lines.line23Box]).toEqual([
      200,
      335,
      85,
      true,
    ]);
  });

  it("a credit is never more than line 22, and line 24 is never below 0.6%", () => {
    const lines = sectionB([account({ contributionsPaid: 5000 })], [employee(7000)]);
    expect([lines.line23, lines.line24]).toEqual([378, 42]);
  });

  it("totals count every row, the statement's too (line-18::b01)", () => {
    const rows = [account(), account({ state: "NV" }), account({ state: "AZ" })];
    const lines = sectionB(rows, [employee(7000)]);
    expect(lines.rows).toHaveLength(3);
    expect([lines.line18g, lines.line18h]).toEqual([3 * 189, 3 * 189]);
  });
});
