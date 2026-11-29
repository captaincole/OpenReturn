/*
 * FTB 3831's arithmetic: the form's one published example, the chart's band
 * edges, the $30,000 limit and the carryover lines.
 */

import { describe, expect, it } from "vitest";
import {
  ANNUAL_CREDIT_LIMIT,
  carryoverToFutureYears,
  creditForHours,
  passThroughTotal,
  priorYearCarryover,
  totalAvailable,
  worksheetTotal,
} from "../../../../../src/state/ca/3831/lines.js";
import { claimedIndividuals, ownCreditLines } from "../../../../../src/state/ca/3831/ownCredit.js";

const business = (individuals: Array<[string, number, boolean]>) => ({
  owner: "taxpayer" as const,
  wagesDeductedOn: "schedule_c" as const,
  throughDisregardedSmllc: false,
  eligibleIndividuals: individuals.map(([name, hoursWorked, tentativeCreditReservation]) => ({
    name,
    hoursWorked,
    tentativeCreditReservation,
  })),
});

describe("FTB 3831 instructions, Example of the HHTC Calculation (ca-3831-form-2025::sec::example-of-the-hhtc-calculation::b01)", () => {
  it("Jane Smith, 580 hours: column (c) $2,500, Worksheet 1 line 2 and Part I line 1 $2,500", () => {
    const lines = ownCreditLines(business([["Jane Smith", 580, true]]));
    expect(lines.rows).toEqual([{ individual: "Jane Smith", hours: 580, credit: 2500 }]);
    expect(lines.line1).toBe(2500);
    expect(lines.lineA).toBe("yes");
  });
});

describe("FTB 3831 Credit amounts chart (::credit-amount::b01)", () => {
  it.each([
    [0, 0],
    [499, 0],
    [499.5, 0],
    [500, 2500],
    [999, 2500],
    [999.5, 2500],
    [1000, 5000],
    [1499, 5000],
    [1500, 7500],
    [1999, 7500],
    [2000, 10000],
    [3100, 10000],
  ])("%s hours give a credit of %s", (hours, credit) => {
    expect(creditForHours(hours)).toBe(credit);
  });
});

describe("FTB 3831 line 1 limit and totals", () => {
  it("the sum of column (c) is limited to $30,000", () => {
    expect(worksheetTotal([10000, 10000, 7500, 5000])).toBe(ANNUAL_CREDIT_LIMIT);
    expect(worksheetTotal([10000, 10000, 7500])).toBe(27500);
    expect(worksheetTotal([10000, 10000, 10000])).toBe(30000);
    expect(worksheetTotal([])).toBe(0);
  });

  it("each row takes its own band: 2,000, 1,500 and 1,000 hours give $22,500, not three times $10,000", () => {
    const lines = ownCreditLines(
      business([
        ["A", 2000, true],
        ["B", 1500, true],
        ["C", 1000, true],
      ]),
    );
    expect(lines.rows.map((row) => row.credit)).toEqual([10000, 7500, 5000]);
    expect(lines.line1).toBe(22500);
  });

  it("line 1 is never more than $30,000, whatever the rows", () => {
    for (let count = 1; count <= 25; count += 1) {
      const rows = Array.from({ length: count }, (_, index): [string, number, boolean] => [
        `Person ${index}`,
        2000,
        true,
      ]);
      expect(ownCreditLines(business(rows)).line1).toBeLessThanOrEqual(ANNUAL_CREDIT_LIMIT);
    }
  });

  it("an individual with no reservation is not claimed, and none at all answers No and stops", () => {
    const mixed = business([
      ["Has one", 1200, true],
      ["Has none", 2000, false],
    ]);
    expect(claimedIndividuals(mixed.eligibleIndividuals).map((each) => each.name)).toEqual([
      "Has one",
    ]);
    expect(ownCreditLines(mixed).line1).toBe(5000);
    const none = ownCreditLines(business([["Has none", 2000, false]]));
    expect(none).toEqual({ lineA: "no", rows: [] });
  });

  it("line 2 keeps cents while adding and rounds the total; line 3 rounds", () => {
    expect(passThroughTotal([600.4, 600.4])).toBe(1201);
    expect(passThroughTotal([1250.6])).toBe(1251);
    expect(priorYearCarryover(1999.5)).toBe(2000);
    expect(priorYearCarryover(-5)).toBe(0);
  });

  it("line 4 is lines 1 to 3; line 6 is line 4 less 5a, 5b and 5c, never below 0", () => {
    expect(totalAvailable(30000, 1251, 2000)).toBe(33251);
    expect(totalAvailable(undefined, undefined, 700)).toBe(700);
    expect(carryoverToFutureYears(33251, 6685, 0, 0)).toBe(26566);
    expect(carryoverToFutureYears(5000, 5000, 0, 0)).toBe(0);
    expect(carryoverToFutureYears(5000, 6000, 0, 0)).toBe(0);
  });
});
