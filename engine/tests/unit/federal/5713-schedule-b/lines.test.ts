/*
 * Schedule B (Form 5713) pure rules: column (6) for an IC-DISC shareholder,
 * one schedule per boycott, one row per boycott operation, and line o. The
 * instructions publish no example with numbers; the cases below are limit
 * tests and the instructions' own steps.
 */

import { describe, expect, it } from "vitest";
import type {
  AttributedOperation,
  BoycottOperation,
  InternationalBoycottAttributedValue,
  InternationalBoycottReportValue,
} from "../../../../src/facts/index.js";
import {
  ISRAEL,
  ROWS_PER_SCHEDULE,
  allCopiesTotals,
  copyTotals,
  icDiscColumn6,
  overflows,
  scheduleBCopies,
  unknownOperationIds,
  unsettledOperations,
  type ScheduleBCopy,
} from "../../../../src/federal/5713-schedule-b/lines.js";

const operation = (id: string, table: BoycottOperation["table"], country: string) =>
  ({
    id,
    table,
    country,
    person: "taxpayer",
    activityCode: "541330",
    activityDescription: "Engineering services",
  }) satisfies BoycottOperation;

const report = (operations: BoycottOperation[]): InternationalBoycottReportValue => ({
  entities: [],
  operations,
  requests: [],
});

const attributed = (operations: AttributedOperation[]): InternationalBoycottAttributedValue => ({
  operations,
});

describe("Schedule B (Form 5713) column (6) (irs-5713-schb-form-2025::sec::columns-1-through-7::b03)", () => {
  it("follows the steps: taxable income less the Schedule J line 7 part, times the pro rata share", () => {
    const share = icDiscColumn6({
      taxableIncome: 48000,
      scheduleJLine7Portion: 6400,
      proRataShare: 0.25,
    });
    expect(share).toBe(10400);
  });

  it("takes the whole remainder for a sole shareholder, and no 16/17 for an individual", () => {
    expect(icDiscColumn6({ taxableIncome: 17000, scheduleJLine7Portion: 0, proRataShare: 1 })).toBe(
      17000,
    );
  });

  it("is 0 when the Schedule J line 7 part is at least the taxable income", () => {
    expect(
      icDiscColumn6({ taxableIncome: 5000, scheduleJLine7Portion: 5000, proRataShare: 1 }),
    ).toBe(0);
    expect(
      icDiscColumn6({ taxableIncome: 5000, scheduleJLine7Portion: 9000, proRataShare: 1 }),
    ).toBe(0);
  });

  it("is never more than the IC-DISC's taxable income attributable to the operation", () => {
    for (const share of [0.01, 0.5, 1]) {
      const column6 = icDiscColumn6({
        taxableIncome: 30000,
        scheduleJLine7Portion: 2500,
        proRataShare: share,
      });
      expect(column6).toBeLessThanOrEqual(30000);
    }
  });
});

describe("Schedule B (Form 5713) one schedule per boycott (irs-5713-schb-form-2025::sec::face-page-1::b01)", () => {
  const value = report([
    operation("az", "other_boycott", "Azerbaijan"),
    operation("kw", "listed_israel", "Kuwait"),
    operation("om", "nonlisted_israel", "Oman"),
    operation("qa", "listed_israel", "Qatar"),
    operation("pk", "other_boycott", "Pakistan"),
  ]);
  const amounts = attributed([
    { operationId: "az", boycottOperation: true, boycottedCountry: "Armenia", foreignTaxes: 10 },
    { operationId: "kw", boycottOperation: true, foreignTaxes: 20 },
    { operationId: "om", boycottOperation: true, subpartFIncome: 30 },
    { operationId: "qa", boycottOperation: false },
    { operationId: "pk", boycottOperation: true, boycottedCountry: " armenia " },
  ]);

  it("puts lines 8 and 9 of Form 5713 on the Israel schedule first, then the others by boycotted country", () => {
    const copies = scheduleBCopies(value, amounts);
    expect(copies.map((copy) => copy.boycottedCountry)).toEqual([ISRAEL, "Armenia"]);
    expect(copies[0].rows.map((row) => row.operationId)).toEqual(["kw", "om"]);
    expect(copies[1].rows.map((row) => row.operationId)).toEqual(["az", "pk"]);
  });

  it("leaves off an operation that is not a boycott operation (boycott-operations::b01)", () => {
    const ids = scheduleBCopies(value, amounts).flatMap((copy) =>
      copy.rows.map((row) => row.operationId),
    );
    expect(ids).not.toContain("qa");
  });

  it("prints no Israel schedule when no Israel operation is a boycott operation", () => {
    const only = attributed([
      { operationId: "az", boycottOperation: true, boycottedCountry: "Armenia" },
      { operationId: "kw", boycottOperation: false },
      { operationId: "om", boycottOperation: false },
      { operationId: "qa", boycottOperation: false },
      { operationId: "pk", boycottOperation: false },
    ]);
    expect(scheduleBCopies(value, only).map((copy) => copy.boycottedCountry)).toEqual(["Armenia"]);
  });

  it("names the operations it cannot settle: no entry, or line 10 with no boycotted country", () => {
    const partial = attributed([
      { operationId: "az", boycottOperation: true },
      { operationId: "kw", boycottOperation: true },
      { operationId: "pk", boycottOperation: false },
    ]);
    expect(unsettledOperations(value, partial)).toEqual(["az", "om", "qa"]);
    expect(unsettledOperations(value, amounts)).toEqual([]);
  });

  it("names an entry whose operation is not in the report", () => {
    const extra = attributed([
      ...amounts.operations,
      { operationId: "zz", boycottOperation: false },
    ]);
    expect(unknownOperationIds(value, extra)).toEqual(["zz"]);
    expect(unknownOperationIds(value, amounts)).toEqual([]);
  });
});

const copyOf = (rows: Partial<ScheduleBCopy["rows"][number]>[]): ScheduleBCopy => ({
  boycottedCountry: ISRAEL,
  rows: rows.map((row, index) => ({
    operationId: `op-${index}`,
    country: "Kuwait",
    activityCode: "541330",
    activityDescription: "Engineering services",
    ...row,
  })),
});

describe("Schedule B (Form 5713) line o", () => {
  it("adds each column with the cents kept and rounds the total once", () => {
    const totals = copyTotals(copyOf([{ foreignTaxes: 4200 }, { foreignTaxes: 1275.4 }]));
    expect(totals.foreignTaxes).toBe(5475);
    expect(
      copyTotals(copyOf([{ foreignTaxes: 100.4 }, { foreignTaxes: 100.4 }])).foreignTaxes,
    ).toBe(201);
  });

  it("is blank in a column with no amount, and column (7) is always blank for an individual", () => {
    const totals = copyTotals(copyOf([{ subpartFIncome: 23500 }]));
    expect(totals.foreignTaxes).toBeUndefined();
    expect(totals.icDiscIncome).toBeUndefined();
    expect(totals.fscIncome).toBeUndefined();
    expect(totals.subpartFIncome).toBe(23500);
  });

  it("equals the sum of its rows when every row is whole dollars", () => {
    const rows = [{ subpartFIncome: 10 }, { subpartFIncome: 25 }, { icDiscIncome: 7 }];
    const totals = copyTotals(copyOf(rows));
    expect(totals.subpartFIncome).toBe(35);
    expect(totals.icDiscIncome).toBe(7);
  });

  it("adds the line o of every schedule for Schedule C (Form 5713)", () => {
    const israel = copyOf([{ foreignTaxes: 1275.4 }, { subpartFIncome: 10 }]);
    const other = {
      ...copyOf([{ foreignTaxes: 880 }, { subpartFIncome: 6820.55 }]),
      boycottedCountry: "Armenia",
    };
    expect(allCopiesTotals([israel, other])).toEqual({
      foreignTaxes: 1275 + 880,
      subpartFIncome: 10 + 6821,
      icDiscIncome: undefined,
      fscIncome: undefined,
    });
  });

  it("overflows only past 14 rows", () => {
    const rows = (count: number) => Array.from({ length: count }, () => ({ foreignTaxes: 1 }));
    expect(overflows(copyOf(rows(ROWS_PER_SCHEDULE)))).toBe(false);
    expect(overflows(copyOf(rows(ROWS_PER_SCHEDULE + 1)))).toBe(true);
  });
});

describe("Schedule B (Form 5713) columns (2) and (3) (decision 5713-schedule-b-1)", () => {
  const value = report([operation("kw", "listed_israel", "Kuwait")]);

  it("takes the report's activity when the entry states none", () => {
    const [copy] = scheduleBCopies(
      value,
      attributed([{ operationId: "kw", boycottOperation: true }]),
    );
    expect(copy.rows[0].activityCode).toBe("541330");
    expect(copy.rows[0].activityDescription).toBe("Engineering services");
  });

  it("takes the operation's own activity when the entry states it", () => {
    const entry: AttributedOperation = {
      operationId: "kw",
      boycottOperation: true,
      activityCode: "237110",
      activityDescription: "Water and sewer line construction",
    };
    const [copy] = scheduleBCopies(value, attributed([entry]));
    expect(copy.rows[0].activityCode).toBe("237110");
    expect(copy.rows[0].activityDescription).toBe("Water and sewer line construction");
  });
});
