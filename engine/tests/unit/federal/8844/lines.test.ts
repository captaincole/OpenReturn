/*
 * Form 8844 arithmetic. The instructions publish no example with numbers
 * (corpus search and a web search, 2026-11-27), so these are the stated rules
 * and their limits: the qualification tests, the $15,000 limit and its
 * reduction for work opportunity credit wages, the 20% rate, and the split
 * of line 2 among the businesses that paid the wages.
 */

import { describe, expect, it } from "vitest";
import type { EmpowermentZoneEmployeeFactValue } from "../../../../src/facts/index.js";
import {
  CREDIT_RATE,
  WAGE_LIMIT_PER_EMPLOYEE,
  countedWagesOf,
  countedWagesOfPerson,
  creditByEmployer,
  isQualifiedZoneEmployee,
  line1Of,
  line2Of,
  line4Of,
  wageLimitOf,
  waitsOnDisabilityAnswer,
} from "../../../../src/federal/8844/lines.js";

const employee = (
  value: Partial<EmpowermentZoneEmployeeFactValue> = {},
): EmpowermentZoneEmployeeFactValue => ({
  name: "Test Employee",
  employerKey: "business.test",
  zone: "Fresno, CA",
  livesAndWorksInZone: true,
  fivePercentOwner: false,
  relatedToTaxpayer: false,
  excludedBusiness: false,
  employedAtLeast90Days: true,
  zoneWages: 10000,
  ...value,
});

describe("Form 8844 constants", () => {
  it("are the 2025 amounts of the instructions (general-instructions::b01)", () => {
    expect(WAGE_LIMIT_PER_EMPLOYEE).toBe(15000);
    expect(CREDIT_RATE).toBe(0.2);
  });
});

describe("a qualified zone employee (empowerment-zones::b02, qualified-zone-employees::b01 to ::b03)", () => {
  it("qualifies when every test is met", () => {
    expect(isQualifiedZoneEmployee(employee())).toBe(true);
  });

  it.each([
    ["does not live and work in the zone", { livesAndWorksInZone: false }],
    ["is a 5% owner", { fivePercentOwner: true }],
    ["is a relative or dependent", { relatedToTaxpayer: true }],
    ["works at an excluded business", { excludedBusiness: true }],
    ["worked fewer than 90 days", { employedAtLeast90Days: false }],
  ])("does not qualify when the employee %s", (_, change) => {
    expect(isQualifiedZoneEmployee(employee(change))).toBe(false);
    expect(countedWagesOf(employee(change))).toBe(0);
  });

  it.each(["misconduct", "disability"] as const)(
    "an early termination for %s lifts the 90-day rule (qualified-zone-employees::b03)",
    (reason) => {
      const shortStay = employee({ employedAtLeast90Days: false, earlyTermination: reason });
      expect(isQualifiedZoneEmployee(shortStay)).toBe(true);
      expect(countedWagesOf(shortStay)).toBe(10000);
    },
  );

  it("rejects expired Washington, DC and undesignated zones (8844-F5)", () => {
    for (const badZone of ["Washington, DC", "Washington, D.C.", "Austin, TX", "Atlanta, GA", ""]) {
      const invalid = employee({ zone: badZone });
      expect(isQualifiedZoneEmployee(invalid)).toBe(false);
      expect(countedWagesOf(invalid)).toBe(0);
    }
  });

  it("accepts designated urban and rural zones with case/whitespace and parenthetical variants (8844-F5)", () => {
    for (const validZone of [
      "Fresno, CA",
      "  fresno,   ca ",
      "Los Angeles, CA",
      "Los Angeles, CA (city and county)",
      "Philadelphia, PA/Camden, NJ",
      "Philadelphia, PA / Camden, NJ",
      "St. Louis, MO/East St. Louis, IL",
      "Huntington, WV/Ironton, OH",
      "Desert Communities, CA",
      "Desert Communities, CA (part of Riverside County)",
      "Rio Grande Valley, TX",
      "Rio Grande Valley, TX (parts of Cameron, Hidalgo, Starr, and Willacy Counties)",
      "Oglala Sioux Tribe, SD (parts of Jackson and Bennett Counties and all of Shannon County)",
      "Middle Rio Grande FUTURO Communities, TX",
    ]) {
      expect(isQualifiedZoneEmployee(employee({ zone: validZone }))).toBe(true);
    }
  });

  it("disqualifies disability early termination when disability ends before day 90 without a reemployment offer (8844-F6)", () => {
    const recoveredNoOffer = employee({
      employedAtLeast90Days: false,
      earlyTermination: "disability",
      disabilityEndedBefore90Days: true,
      zoneWages: 5000,
    });
    expect(isQualifiedZoneEmployee(recoveredNoOffer)).toBe(false);
    expect(countedWagesOf(recoveredNoOffer)).toBe(0);

    const recoveredDeclinedOffer = employee({
      employedAtLeast90Days: false,
      earlyTermination: "disability",
      disabilityEndedBefore90Days: true,
      offeredReemploymentAfterDisability: false,
      zoneWages: 5000,
    });
    expect(isQualifiedZoneEmployee(recoveredDeclinedOffer)).toBe(false);
    expect(countedWagesOf(recoveredDeclinedOffer)).toBe(0);

    const recoveredWithOffer = employee({
      employedAtLeast90Days: false,
      earlyTermination: "disability",
      disabilityEndedBefore90Days: true,
      offeredReemploymentAfterDisability: true,
      zoneWages: 5000,
    });
    expect(isQualifiedZoneEmployee(recoveredWithOffer)).toBe(true);
    expect(countedWagesOf(recoveredWithOffer)).toBe(5000);
  });

  it("waits for the disability answers only while they decide whether the employee counts (8844-F6)", () => {
    const disabled = { employedAtLeast90Days: false, earlyTermination: "disability" as const };
    expect(waitsOnDisabilityAnswer(employee(disabled))).toBe(true);
    expect(
      waitsOnDisabilityAnswer(employee({ ...disabled, disabilityEndedBefore90Days: true })),
    ).toBe(true);
    expect(
      waitsOnDisabilityAnswer(employee({ ...disabled, disabilityEndedBefore90Days: false })),
    ).toBe(false);
    expect(
      waitsOnDisabilityAnswer(
        employee({
          ...disabled,
          disabilityEndedBefore90Days: true,
          offeredReemploymentAfterDisability: false,
        }),
      ),
    ).toBe(false);
    expect(waitsOnDisabilityAnswer(employee({ ...disabled, livesAndWorksInZone: false }))).toBe(
      false,
    );
    expect(waitsOnDisabilityAnswer(employee({ earlyTermination: "disability" }))).toBe(false);
  });

  it("honors continuity of employment across a mere change in business form (8844-F7)", () => {
    const continued = employee({
      employedAtLeast90Days: false,
      continuedAfterBusinessFormChange: true,
      zoneWages: 8000,
    });
    expect(isQualifiedZoneEmployee(continued)).toBe(true);
    expect(countedWagesOf(continued)).toBe(8000);

    const notContinued = employee({
      employedAtLeast90Days: false,
      continuedAfterBusinessFormChange: false,
      zoneWages: 8000,
    });
    expect(isQualifiedZoneEmployee(notContinued)).toBe(false);
    expect(countedWagesOf(notContinued)).toBe(0);
  });
});

describe("one employee of two of the return's businesses (line-2::b01; usc-26-2025::sec::s1397::b)", () => {
  it("shares one $15,000 limit in proportion to the wages (8844-F4)", () => {
    const shares = countedWagesOfPerson([
      employee({ zoneWages: 12000 }),
      employee({ employerKey: "business.second", zoneWages: 10000 }),
    ]);
    expect(shares[0] + shares[1]).toBeCloseTo(15000, 6);
    expect(shares[0]).toBeCloseTo((12000 * 15000) / 22000, 6);
  });

  it("lowers the one limit by all of the person's work opportunity credit wages", () => {
    const shares = countedWagesOfPerson([
      employee({ zoneWages: 12000, workOpportunityCreditWages: 2000 }),
      employee({
        employerKey: "business.second",
        zoneWages: 10000,
        workOpportunityCreditWages: 1000,
      }),
    ]);
    // Zone wages less the work opportunity wages: $10,000 + $9,000; the limit is $15,000 − $3,000.
    expect(shares[0] + shares[1]).toBeCloseTo(12000, 6);
  });

  it("keeps each fact's wages when they fit under the limit", () => {
    expect(
      countedWagesOfPerson([employee({ zoneWages: 6000 }), employee({ zoneWages: 5000 })]),
    ).toEqual([6000, 5000]);
  });
});

describe("the $15,000 limit (specific-instructions::b01)", () => {
  it("counts wages up to the limit, never more", () => {
    expect(countedWagesOf(employee({ zoneWages: 14999 }))).toBe(14999);
    expect(countedWagesOf(employee({ zoneWages: 15000 }))).toBe(15000);
    expect(countedWagesOf(employee({ zoneWages: 15001 }))).toBe(15000);
    expect(countedWagesOf(employee({ zoneWages: 80000 }))).toBe(15000);
  });

  it("is reduced by the wages used for the work opportunity credit", () => {
    expect(wageLimitOf(undefined)).toBe(15000);
    expect(wageLimitOf(6000)).toBe(9000);
    expect(countedWagesOf(employee({ zoneWages: 21000, workOpportunityCreditWages: 6000 }))).toBe(
      9000,
    );
    expect(countedWagesOf(employee({ zoneWages: 4000, workOpportunityCreditWages: 6000 }))).toBe(0);
  });

  it("leaves the work opportunity credit wages out of the zone wages (usc-26-2025::sec::s1396::c)", () => {
    // Under the lowered limit, the zone wages less the work opportunity wages: 9,800.50 − 6,000.
    expect(countedWagesOf(employee({ zoneWages: 9800.5, workOpportunityCreditWages: 6000 }))).toBe(
      3800.5,
    );
    // Above it, the limit decides: min(21,000 − 6,000, 15,000 − 6,000) = 9,000.
    expect(countedWagesOf(employee({ zoneWages: 21000, workOpportunityCreditWages: 6000 }))).toBe(
      9000,
    );
  });

  it("is never below 0 when the work opportunity credit wages are $15,000 or more", () => {
    expect(wageLimitOf(15000)).toBe(0);
    expect(wageLimitOf(20000)).toBe(0);
    expect(countedWagesOf(employee({ workOpportunityCreditWages: 20000 }))).toBe(0);
  });
});

describe("lines 1, 2 and 4", () => {
  it("line 1 keeps the cents of each employee and rounds the total once", () => {
    expect(line1Of([15000, 9800.5, 3400])).toBe(28201);
    expect(line1Of([0.4, 0.4])).toBe(1);
    expect(line1Of([])).toBe(0);
  });

  it("line 2 is 20% of line 1, to the nearest dollar", () => {
    expect(line2Of(28201)).toBe(5640);
    expect(line2Of(15000)).toBe(3000);
    expect(line2Of(3)).toBe(1);
    expect(line2Of(0)).toBe(0);
  });

  it("line 2 is never more than $3,000 for each qualified employee", () => {
    const wages = [80000, 15000, 40000].map((zoneWages) => countedWagesOf(employee({ zoneWages })));
    expect(line2Of(line1Of(wages))).toBe(3 * 3000);
  });

  it("line 4 adds lines 2 and 3", () => {
    expect(line4Of(5640, 1200)).toBe(6840);
    expect(line4Of(5640, 0)).toBe(5640);
  });
});

describe("line 2 among the employers (line-2::b01)", () => {
  it("splits line 2 by the counted wages, in whole dollars that add to line 2", () => {
    const split = creditByEmployer(
      7960,
      new Map([
        ["business.a", 24800.5],
        ["farm.b", 15000],
      ]),
    );
    expect([...split.values()]).toEqual([4960, 3000]);
    expect([...split.values()].reduce((total, share) => total + share, 0)).toBe(7960);
  });

  it("gives one employer all of line 2", () => {
    expect([...creditByEmployer(5640, new Map([["business.a", 28200.5]])).values()]).toEqual([
      5640,
    ]);
  });

  it("gives 0 to an employer with no counted wages", () => {
    const split = creditByEmployer(
      3000,
      new Map([
        ["business.a", 15000],
        ["business.b", 0],
      ]),
    );
    expect([...split.values()]).toEqual([3000, 0]);
  });
});
