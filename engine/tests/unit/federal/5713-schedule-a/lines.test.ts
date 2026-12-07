/*
 * Schedule A (Form 5713) arithmetic: the published example of Temp. Reg.
 * 26 CFR 7.999-1(e) (the only one with numbers), and limit tests that need no
 * source.
 */

import { describe, expect, it } from "vitest";
import type {
  BoycottOperation,
  InternationalBoycottReportValue,
} from "../../../../src/facts/index.js";
import {
  columnTotals,
  factorText,
  internationalBoycottFactor,
  line1Of,
  scheduleALines,
  scheduleRow,
} from "../../../../src/federal/5713-schedule-a/lines.js";
import { scheduleACopies } from "../../../../src/federal/5713-schedule-a/schedules.js";

const sale = (id: string, sales: number) =>
  scheduleRow(id, "Saudi Arabia", { purchases: 0, sales, payroll: 0 });

describe("Temp. Reg. 26 CFR 7.999-1(e)(1), Example (sales of $10, $40 and $25; $500 abroad)", () => {
  it("adds the three operations' sales and divides by the operations abroad: 75 / 500 = 0.15", () => {
    const rows = [sale("one", 10), sale("two", 40), sale("three", 25)];
    const lines = scheduleALines(rows, {
      foreignPurchases: 0,
      foreignSales: 500,
      foreignPayroll: 0,
    });
    expect(lines.line1).toBe(75);
    expect(lines.line2d).toBe(500);
    expect(lines.line3).toBe(0.15);
    expect(factorText(0.15)).toBe("0.1500");
  });

  it("takes two operations out of the numerator and not the denominator: 25 / 500 = 0.05", () => {
    const lines = scheduleALines([sale("three", 25)], {
      foreignPurchases: 0,
      foreignSales: 500,
      foreignPayroll: 0,
    });
    expect(lines.line3).toBe(0.05);
  });
});

describe("Temp. Reg. 26 CFR 7.999-1(e)(2), Example (sales of $50 and $100; $500 abroad)", () => {
  it("is 150 / 500 = 0.3 before the transitional day count", () => {
    expect(internationalBoycottFactor(150, 500)).toBe(0.3);
  });
});

describe("Schedule A limits", () => {
  it("rounds each cell to the dollar and adds the rows as printed", () => {
    const rows = [
      scheduleRow("a", "Kuwait", { purchases: 10.5, sales: 0.49, payroll: 99.5 }),
      scheduleRow("b", "Qatar", { purchases: 10.5, sales: 0.49, payroll: 0.5 }),
    ];
    expect(rows[0]).toMatchObject({ purchases: 11, sales: 0, payroll: 100 });
    const totals = columnTotals(rows);
    expect(totals).toEqual({ purchases: 22, sales: 0, payroll: 101 });
    expect(line1Of(totals)).toBe(123);
  });

  it("line 2d is the sum of lines 2a to 2c", () => {
    const lines = scheduleALines([], {
      foreignPurchases: 100.4,
      foreignSales: 200.5,
      foreignPayroll: 300,
    });
    expect([lines.line2a, lines.line2b, lines.line2c, lines.line2d]).toEqual([100, 201, 300, 601]);
    expect(lines.line1).toBe(0);
    expect(lines.line3).toBe(0);
  });

  it("rounds the factor to four places, half up", () => {
    expect(internationalBoycottFactor(1, 3)).toBe(0.3333);
    expect(internationalBoycottFactor(2, 3)).toBe(0.6667);
    expect(internationalBoycottFactor(12345, 100000)).toBe(0.1235);
    expect(factorText(0.0132)).toBe("0.0132");
    expect(factorText(1)).toBe("1.0000");
  });

  it("is 1 when every operation abroad is a boycott operation, and never more", () => {
    const rows = [scheduleRow("a", "Iraq", { purchases: 40, sales: 50, payroll: 10 })];
    const lines = scheduleALines(rows, {
      foreignPurchases: 40,
      foreignSales: 50,
      foreignPayroll: 10,
    });
    expect(lines.line3).toBe(1);
  });

  it("is 0 with nothing abroad", () => {
    expect(internationalBoycottFactor(0, 0)).toBe(0);
  });

  it("is a gap when a boycott column is more than its line 2 total", () => {
    const rows = [scheduleRow("a", "Iraq", { purchases: 0, sales: 600, payroll: 0 })];
    const lines = scheduleALines(rows, {
      foreignPurchases: 0,
      foreignSales: 500,
      foreignPayroll: 900,
    });
    expect(typeof lines.line3).toBe("string");
    expect(lines.line3).toContain("line 2b");
    expect(lines.line2d).toBe(1400);
  });
});

const operation = (
  id: string,
  table: BoycottOperation["table"],
  country: string,
): BoycottOperation => ({
  id,
  table,
  country,
  person: "taxpayer",
  activityCode: "423800",
  activityDescription: "Machinery wholesale",
});

const report: InternationalBoycottReportValue = {
  entities: [],
  operations: [
    operation("sa", "listed_israel", "Saudi Arabia"),
    operation("om", "nonlisted_israel", "Oman"),
    operation("az", "other_boycott", "Azerbaijan"),
  ],
  requests: [],
};

const amounts = (operationId: string, purchases = 1, sales = 2, payroll = 3) => ({
  operationId,
  purchases,
  sales,
  payroll,
});

const denominator = { foreignPurchases: 100, foreignSales: 100, foreignPayroll: 100 };

describe("Schedule A schedules: one per boycott, joined to the report by operation id", () => {
  it("prints one row per operation, column (1) the operation's country, a rebutted one left out", () => {
    const outcome = scheduleACopies(report, {
      schedules: [
        {
          boycottedCountry: "Israel",
          operations: [amounts("sa"), { operationId: "om", rebutted: true }],
        },
        { boycottedCountry: "Armenia", operations: [amounts("az", 6, 0, 0)] },
      ],
      ...denominator,
    });
    expect("copies" in outcome).toBe(true);
    if (!("copies" in outcome)) return;
    const [israel, other] = outcome.copies;
    expect(israel.israel).toBe(true);
    expect(israel.rows.map((row) => row.country)).toEqual(["Saudi Arabia"]);
    expect(israel.lines.line1).toBe(6);
    expect(israel.lines.line3).toBe(0.02);
    expect(other).toMatchObject({ israel: false, boycottedCountry: "Armenia" });
    expect(other.lines.line3).toBe(0.02);
  });

  it("waits while an operation of the boycott of Israel has no amounts", () => {
    const outcome = scheduleACopies(report, {
      schedules: [{ boycottedCountry: "Israel", operations: [amounts("sa")] }],
      ...denominator,
    });
    expect(outcome).toEqual({ waitingFor: ["om"] });
  });

  it("waits while an operation that is not rebutted lacks a column", () => {
    const outcome = scheduleACopies(report, {
      schedules: [{ boycottedCountry: "Armenia", operations: [{ operationId: "az", sales: 4 }] }],
      ...denominator,
    });
    expect(outcome).toEqual({ waitingFor: ["az"] });
  });

  it("is a gap for an unknown operation, an operation on two schedules, the wrong boycott, or a boycott twice", () => {
    const gapOf = (schedules: Parameters<typeof scheduleACopies>[1]["schedules"]) => {
      const outcome = scheduleACopies(report, { schedules, ...denominator });
      return "gap" in outcome ? outcome.gap : undefined;
    };
    expect(gapOf([{ boycottedCountry: "Israel", operations: [amounts("xx")] }])).toContain("xx");
    expect(
      gapOf([
        { boycottedCountry: "Armenia", operations: [amounts("az")] },
        { boycottedCountry: "Cyprus", operations: [amounts("az")] },
      ]),
    ).toContain("two schedules");
    expect(gapOf([{ boycottedCountry: "Israel", operations: [amounts("az")] }])).toContain(
      "line 10",
    );
    expect(gapOf([{ boycottedCountry: "Armenia", operations: [amounts("sa")] }])).toContain(
      "line 8 or 9",
    );
    expect(
      gapOf([
        { boycottedCountry: "Armenia", operations: [] },
        { boycottedCountry: " armenia ", operations: [] },
      ]),
    ).toContain("one boycotted country");
  });

  it("5713-schedule-a-F3: waits for unlisted line 10 (other_boycott) operations when a non-Israel schedule files", () => {
    const twoOther: InternationalBoycottReportValue = {
      ...report,
      operations: [...report.operations, operation("az-2", "other_boycott", "Azerbaijan")],
    };
    const waiting = scheduleACopies(twoOther, {
      schedules: [{ boycottedCountry: "Armenia", operations: [amounts("az", 10, 20, 30)] }],
      ...denominator,
    });
    expect(waiting).toEqual({ waitingFor: ["az-2"] });

    const rebutted = scheduleACopies(twoOther, {
      schedules: [
        {
          boycottedCountry: "Armenia",
          operations: [amounts("az", 10, 20, 30), { operationId: "az-2", rebutted: true }],
        },
      ],
      ...denominator,
    });
    expect("copies" in rebutted).toBe(true);
  });

  it("5713-schedule-a-F4: excludes outsideBoycottingCountry operations from presumption while allowing explicit inclusion", () => {
    const withOutside: InternationalBoycottReportValue = {
      entities: [],
      operations: [
        operation("sa", "listed_israel", "Saudi Arabia"),
        { ...operation("uk-rel", "listed_israel", "Saudi Arabia"), outsideBoycottingCountry: true },
        operation("az", "other_boycott", "Azerbaijan"),
        { ...operation("fr-rel", "other_boycott", "Azerbaijan"), outsideBoycottingCountry: true },
      ],
      requests: [],
    };
    const omitted = scheduleACopies(withOutside, {
      schedules: [
        { boycottedCountry: "Israel", operations: [amounts("sa", 10, 0, 0)] },
        { boycottedCountry: "Armenia", operations: [amounts("az", 5, 0, 0)] },
      ],
      ...denominator,
    });
    expect("copies" in omitted).toBe(true);
    if (!("copies" in omitted)) return;
    expect(omitted.copies[0].rows.map((row) => row.operationId)).toEqual(["sa"]);
    expect(omitted.copies[1].rows.map((row) => row.operationId)).toEqual(["az"]);

    // Explicitly including a boycott-connected outside operation still works
    const included = scheduleACopies(withOutside, {
      schedules: [
        {
          boycottedCountry: "Israel",
          operations: [amounts("sa", 10, 0, 0), amounts("uk-rel", 20, 0, 0)],
        },
      ],
      ...denominator,
    });
    expect("copies" in included).toBe(true);
    if (!("copies" in included)) return;
    expect(included.copies[0].rows.map((row) => row.operationId)).toEqual(["sa", "uk-rel"]);
    expect(included.copies[0].lines.line1).toBe(30);
  });
});
