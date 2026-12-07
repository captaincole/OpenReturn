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

describe("law audit: 3831-F4 (120% California minimum wage and Division 6 UIC withholding)", () => {
  it("disallows the whole business when the employer fails the 120% minimum wage or UIC withholding test", () => {
    const lowWageEmployer = {
      ...business([["Alice", 2000, true]]),
      paysAtLeast120PercentMinimumWage: false,
    };
    expect(ownCreditLines(lowWageEmployer)).toEqual({ lineA: "no", rows: [] });

    const noWithholdingEmployer = {
      ...business([["Alice", 2000, true]]),
      wagesSubjectToUicWithholding: false,
    };
    expect(ownCreditLines(noWithholdingEmployer)).toEqual({ lineA: "no", rows: [] });
  });

  it("checks the $19.80/hr 2025 wage floor (120% of $16.50) and UIC withholding per individual", () => {
    const result = ownCreditLines({
      owner: "taxpayer",
      wagesDeductedOn: "schedule_c",
      throughDisregardedSmllc: false,
      eligibleIndividuals: [
        {
          name: "Below Floor",
          hoursWorked: 1000,
          tentativeCreditReservation: true,
          hourlyWage: 19.79,
        },
        {
          name: "At Floor",
          hoursWorked: 1000,
          tentativeCreditReservation: true,
          hourlyWage: 19.8,
          wagesSubjectToUicWithholding: true,
        },
        {
          name: "No UIC Withholding",
          hoursWorked: 1500,
          tentativeCreditReservation: true,
          hourlyWage: 24,
          wagesSubjectToUicWithholding: false,
        },
      ],
    });
    expect(result.lineA).toBe("yes");
    expect(result.rows).toEqual([{ individual: "At Floor", hours: 1000, credit: 5000 }]);
    expect(result.line1).toBe(5000);
  });

  it("stops with lineA = no when every reserved individual fails wage or withholding eligibility", () => {
    const result = ownCreditLines({
      owner: "taxpayer",
      wagesDeductedOn: "schedule_c",
      throughDisregardedSmllc: false,
      eligibleIndividuals: [
        {
          name: "Low Wage",
          hoursWorked: 1000,
          tentativeCreditReservation: true,
          hourlyWage: 19,
        },
      ],
    });
    expect(result).toEqual({ lineA: "no", rows: [] });
  });
});

describe("law audit: 3831-F5 (HHTC certificate validity and one-year expiration)", () => {
  it("excludes an individual without an HHTC certificate or whose certificate expired before 2025", () => {
    const result = ownCreditLines({
      owner: "taxpayer",
      wagesDeductedOn: "schedule_c",
      throughDisregardedSmllc: false,
      eligibleIndividuals: [
        {
          name: "Uncertified",
          hoursWorked: 1000,
          tentativeCreditReservation: true,
          hasHhtcCertificate: false,
        },
        {
          name: "Expired 2023",
          hoursWorked: 2000,
          tentativeCreditReservation: true,
          certificateIssuedDate: "2023-12-31",
        },
        {
          name: "Expired Jan 1 2025",
          hoursWorked: 2000,
          tentativeCreditReservation: true,
          certificateIssuedDate: "2024-01-01",
        },
        {
          name: "Future Cert 2026",
          hoursWorked: 1000,
          tentativeCreditReservation: true,
          certificateIssuedDate: "2026-01-15",
        },
      ],
    });
    expect(result).toEqual({ lineA: "no", rows: [] });
  });

  it("counts all 2025 hours for a 2025 certificate and caps mid-2025 expired certificates to certified hours", () => {
    const result = ownCreditLines({
      owner: "taxpayer",
      wagesDeductedOn: "schedule_c",
      throughDisregardedSmllc: false,
      eligibleIndividuals: [
        {
          name: "Valid All Year",
          hoursWorked: 1500,
          tentativeCreditReservation: true,
          hasHhtcCertificate: true,
          certificateIssuedDate: "2025-02-01",
        },
        {
          name: "Expired Mid 2025",
          hoursWorked: 1200,
          tentativeCreditReservation: true,
          certificateIssuedDate: "2024-06-15",
          hoursWorkedWhileCertified: 600,
        },
        {
          name: "Zero Certified Hours",
          hoursWorked: 1000,
          tentativeCreditReservation: true,
          certificateIssuedDate: "2024-06-15",
          hoursWorkedWhileCertified: 0,
        },
      ],
    });
    expect(result.lineA).toBe("yes");
    expect(result.rows).toEqual([
      { individual: "Valid All Year", hours: 1500, credit: 7500 },
      { individual: "Expired Mid 2025", hours: 600, credit: 2500 },
    ]);
    expect(result.line1).toBe(10000);
  });

  it("returns an unsupported gap when a 2024 certificate expired mid-2025 without certified hours stated", () => {
    const result = ownCreditLines({
      owner: "taxpayer",
      wagesDeductedOn: "schedule_c",
      throughDisregardedSmllc: false,
      eligibleIndividuals: [
        {
          name: "Unsplit Mid-Year Expiration",
          hoursWorked: 1200,
          tentativeCreditReservation: true,
          certificateIssuedDate: "2024-06-15",
        },
      ],
    });
    expect(result.gap).toMatchObject({ unsupported: true });
  });
});
