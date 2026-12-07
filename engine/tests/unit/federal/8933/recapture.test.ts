/*
 * Schedule D (Form 8933): the published examples of the recapture rule,
 * Regulations section 1.45Q-5(g)(6), Examples 1 and 2
 * (cfr-26-2025::sec::s1.45q-5::g-6-i-A to g-6-ii-B), on Schedule D's lines,
 * and the edges of the look-back.
 */

import { describe, expect, it } from "vitest";
import type { CarbonOxideRecaptureFactValue } from "../../../../src/facts/index.js";
import {
  recaptureEventOccurred,
  recaptureOnLine10,
  recapturePartII,
  supplierRecapture,
} from "../../../../src/federal/8933/recapture.js";

const PARTY = { name: "B Oil Co", tin: "00-0000020", address: "1 Field Road" };

/* B's project, A's carbon dioxide: 100,000 tons stored each year (Example 1). */
function event(
  stored: number,
  leaked: number,
  priorYearsStored: [number, number, number],
  supplierEin: string,
): CarbonOxideRecaptureFactValue {
  return {
    owners: [],
    project: {
      site: "enhanced_oil_recovery",
      nameAndLocation: "Field X",
      injectionBegan: "2021-01",
    },
    storedThisYear: stored,
    leaked,
    leakedWillMigrate: leaked,
    regulatoryAgencies: "EPA",
    priorYearsStored,
    allocations: [],
    allocationNotProRata: false,
    owner: PARTY,
    suppliers: [
      {
        name: "A",
        ein: supplierEin,
        industrialFacilityType: "Direct air capture facility",
        years: [
          { yourTons: 90000, rate: 30.07, electedTons: 0 },
          { yourTons: 100000, rate: 27.61, electedTons: 0 },
          { yourTons: 0, rate: 25.15, electedTons: 0 },
        ],
      },
    ],
  };
}

describe("Regulations section 1.45Q-5(g)(6), Example 1: a leak no larger than the year's storage", () => {
  it("10,000 tons leaked in 2024 against 100,000 stored: no recapture event, no Schedule D", () => {
    const value = event(100000, 10000, [100000, 100000, 100000], "00-0000010");
    expect(recapturePartII(value).line5).toBe(-90000);
    expect(recaptureEventOccurred(value)).toBe(false);
  });
});

describe("Regulations section 1.45Q-5(g)(6), Example 2: 190,000 tons leaked in 2025, none stored", () => {
  // 2024 kept 90,000 tons after the 2024 leak; 2023 and 2022 kept 100,000 each.
  const value = event(0, 190000, [90000, 100000, 100000], "00-0000010");
  const partII = recapturePartII(value);

  it("line 5 is 190,000 tons, and LIFO takes 90,000 from 2024 and 100,000 from 2023 (g-6-ii-B)", () => {
    expect(partII.line5).toBe(190000);
    expect(partII.subjectToRecapture).toEqual([90000, 100000, 0]);
    expect(partII.line9Dc).toBe(190000);
    expect(partII.line9E).toBe(0);
  });

  it("the supplier A recaptures $5,467,300: 90,000 × $30.07 plus 100,000 × $27.61 (line 8G)", () => {
    const figures = supplierRecapture(partII, value, value.suppliers[0]!);
    expect(figures.rows.map((row) => row.otherCredit)).toEqual([2706300, 2761000, 0]);
    expect(figures.line8G).toBe(5467300);
    expect(figures.line8E).toBe(0);
    expect(figures.rows.map((row) => row.year)).toEqual([2024, 2023, 2022]);
  });

  it("B, the owner, recaptures nothing on its own line 10 for A's credits; A would if A filed the schedule", () => {
    expect(recaptureOnLine10(value)).toBe(0);
    const ownSupply = event(0, 190000, [90000, 100000, 100000], PARTY.tin);
    expect(recaptureOnLine10(ownSupply)).toBe(5467300);
  });
});

describe("Schedule D look-back edges", () => {
  it("a leak beyond three years: column (c) stops at the three years and line 9E holds the rest", () => {
    const value = event(0, 400000, [90000, 100000, 100000], "00-0000010");
    const partII = recapturePartII(value);
    expect(partII.subjectToRecapture).toEqual([90000, 100000, 100000]);
    expect(partII.line9E).toBe(110000);
  });

  it("elected tons: column (g) for the owner, column (h) and (i) for the rest", () => {
    const value = event(0, 50000, [90000, 100000, 100000], "00-0000010");
    value.suppliers[0]!.years[0] = { yourTons: 50000, rate: 30.07, electedTons: 20000 };
    const figures = supplierRecapture(recapturePartII(value), value, value.suppliers[0]!);
    expect(figures.rows[0]).toMatchObject({
      electedCredit: 601400,
      otherTons: 30000,
      otherCredit: 902100,
    });
    expect(figures.line8E).toBe(601400);
    expect(recaptureOnLine10(value)).toBe(601400);
  });

  it("8933-schedule-d-F1: recaptureOnLine10 normalizes TIN hyphens when matching supplier EIN to owner TIN", () => {
    const value = event(0, 190000, [90000, 100000, 100000], "000000020");
    expect(recaptureOnLine10(value)).toBe(5467300);
  });

  it("8933-schedule-d-F2: supplierRecapture floors column (h) otherTons at 0 so row 8A never reduces row 8B in line 8G", () => {
    const value = event(0, 300, [4000, 0, 0], "00-0000010");
    value.suppliers[0]!.years[0] = { yourTons: 300, rate: 30, electedTons: 500 };
    const figures = supplierRecapture(recapturePartII(value), value, value.suppliers[0]!);
    expect(figures.rows[0]!.otherTons).toBe(0);
    expect(figures.rows[0]!.otherCredit).toBe(0);
    // Row 8B has 100,000 * $27.61 = $2,761,000; row 8A must not reduce it below $2,761,000.
    expect(figures.line8G).toBe(2761000);
  });

  it("8933-schedule-d-F3: recaptureEventOccurred is false when monitoring ended, limited exception applies, or no prior credit was claimed", () => {
    const baseEvent = event(0, 10000, [90000, 100000, 100000], "00-0000010");
    expect(recaptureEventOccurred(baseEvent)).toBe(true);
    expect(recaptureEventOccurred({ ...baseEvent, monitoringEnded: true })).toBe(false);
    expect(recaptureEventOccurred({ ...baseEvent, limitedException: true })).toBe(false);
    expect(recaptureEventOccurred({ ...baseEvent, priorCreditClaimed: false })).toBe(false);
  });
});
