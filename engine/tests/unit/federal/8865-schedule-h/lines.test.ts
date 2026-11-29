/*
 * Schedule H (Form 8865) arithmetic. No published example gives a Schedule H
 * amount; the cases below are the regulations' rules at their edges, with the
 * facts of 26 CFR 1.721(c)-7(b)(5) (Example 5) where they apply.
 */

import { describe, expect, it } from "vitest";
import type {
  AccelerationEvent,
  PartialInterestDisposition,
  Section367Transfer,
} from "../../../../src/facts/index.js";
import {
  accelerationDescription,
  accelerationGain,
  aggregateRetainedBuiltInGain,
  basisAdjustment,
  dispositionDescription,
  inDateOrder,
  isPartialAcceleration,
  printedDate,
  retainedShare,
  section367Description,
  section367Gain,
  successorDescription,
  terminationDescription,
} from "../../../../src/federal/8865-schedule-h/lines.js";

const event = (value: Partial<AccelerationEvent>): AccelerationEvent => ({
  scheduleGLine: "1",
  description: "Event",
  date: "2025-06-30",
  kind: "full",
  remainingBuiltInGain: 100000,
  ...value,
});

const disposition = (value: Partial<PartialInterestDisposition>): PartialInterestDisposition => ({
  description: "Sale",
  date: "2025-06-30",
  indirect: false,
  disposedPercent: 10,
  retainedPercent: 50,
  properties: [{ scheduleGLine: "1", remainingBuiltInGain: 600000 }],
  ...value,
});

const transfer = (value: Partial<Section367Transfer>): Section367Transfer => ({
  scheduleGLine: "1",
  description: "Transfer",
  date: "2025-06-30",
  indirect: false,
  remainingBuiltInGain: 1000000,
  portionOutside367Percent: 30,
  transferee: { name: "FX", address: "Country X" },
  ...value,
});

describe("Part I, a full or deemed acceleration event (1.721(c)-4(c))", () => {
  it("recognizes the whole remaining built-in gain, and the basis rises by the same amount", () => {
    const full = event({ remainingBuiltInGain: 412350.4 });
    expect(accelerationGain(full)).toBe(412350);
    expect(basisAdjustment(full)).toBe(412350);
    expect(isPartialAcceleration(full)).toBe(false);
  });

  it("rounds a half dollar up", () => {
    expect(accelerationGain(event({ remainingBuiltInGain: 1000.5 }))).toBe(1001);
  });

  it("a deemed event cites 1.721(c)-4(b)(4); a full event cites nothing", () => {
    expect(accelerationDescription(event({ kind: "deemed", description: "Elected" }))).toBe(
      "Elected (Regs. sec. 1.721(c)-4(b)(4))",
    );
    expect(accelerationDescription(event({ description: "Contribution" }))).toBe("Contribution");
  });
});

describe("Part I, a partial acceleration event for a regulatory allocation (1.721(c)-5(d)(2))", () => {
  it("recognizes the allocation", () => {
    const partial = event({ kind: "partial_regulatory_allocation", regulatoryAllocation: 18725.6 });
    expect(accelerationGain(partial)).toBe(18726);
    expect(basisAdjustment(partial)).toBe(18726);
    expect(isPartialAcceleration(partial)).toBe(true);
  });

  it("never recognizes more than the remaining built-in gain", () => {
    const partial = event({
      kind: "partial_regulatory_allocation",
      remainingBuiltInGain: 5000,
      regulatoryAllocation: 9000,
    });
    expect(accelerationGain(partial)).toBe(5000);
  });
});

describe("Part I, a partial acceleration event for a section 734 distribution (1.721(c)-5(d)(3))", () => {
  const distribution = (adjustment: number, gain731: number, remaining = 280000) =>
    event({
      kind: "partial_section_734",
      remainingBuiltInGain: remaining,
      section734Adjustment: adjustment,
      section731Gain: gain731,
    });

  it("recognizes the adjustment less the section 731(a) gain", () => {
    expect(accelerationGain(distribution(95500, 12250))).toBe(83250);
  });

  it("is never below zero", () => {
    expect(accelerationGain(distribution(10000, 15000))).toBe(0);
  });

  it("checks column (f) only when the transferor recognizes a gain (part-i-3::b03)", () => {
    expect(isPartialAcceleration(distribution(60000, 15000))).toBe(true);
    expect(isPartialAcceleration(distribution(20000, 30000))).toBe(false);
  });

  it("is never more than the remaining built-in gain", () => {
    expect(accelerationGain(distribution(500000, 0, 280000))).toBe(280000);
  });

  it("the basis column holds the section 734 adjustment (decision 8865-schedule-h-1)", () => {
    expect(basisAdjustment(distribution(95500, 12250))).toBe(95500);
  });
});

describe("Part IV, the remaining built-in gain of the interest retained (1.704-3(a)(7))", () => {
  it("keeps the share retained of each property, and the total rounds once", () => {
    const row = disposition({
      disposedPercent: 4,
      retainedPercent: 50,
      properties: [
        { scheduleGLine: "1", remainingBuiltInGain: 790000 },
        { scheduleGLine: "3", remainingBuiltInGain: 395500 },
        { scheduleGLine: "6", remainingBuiltInGain: 101250 },
      ],
    });
    // 1,286,750 × 50 / 54 = 1,191,435.19.
    expect(aggregateRetainedBuiltInGain(row)).toBe(1191435);
  });

  it("the total equals its parts when each part is whole", () => {
    const row = disposition({
      disposedPercent: 6,
      retainedPercent: 54,
      properties: [
        { scheduleGLine: "1", remainingBuiltInGain: 900000 },
        { scheduleGLine: "3", remainingBuiltInGain: 450000 },
      ],
    });
    expect(aggregateRetainedBuiltInGain(row)).toBe(810000 + 405000);
  });

  it("the share retained is never more than 1 and is 0 with no interest", () => {
    expect(retainedShare(disposition({ disposedPercent: 0, retainedPercent: 40 }))).toBe(1);
    expect(retainedShare(disposition({ disposedPercent: 0, retainedPercent: 0 }))).toBe(0);
  });

  it("says whether the interest was direct or indirect", () => {
    expect(dispositionDescription(disposition({ indirect: true }))).toBe(
      "Sale (indirect interest, through one or more partnerships)",
    );
  });
});

describe("Part V, a section 367 transfer (1.721(c)-5(e))", () => {
  it("Example 5 (1.721(c)-7(b)(5)): the gain is the remaining built-in gain of the 30% portion of CFC1", () => {
    // The example gives no remaining built-in gain in year 3; $1,000,000 is this test's own.
    expect(section367Gain(transfer({}))).toBe(300000);
  });

  it("is 0 when U.S. persons are treated as transferring all of it, and the whole gain at 100%", () => {
    expect(section367Gain(transfer({ portionOutside367Percent: 0 }))).toBe(0);
    expect(section367Gain(transfer({ portionOutside367Percent: 100 }))).toBe(1000000);
  });

  it("says whether the transfer was direct or indirect", () => {
    expect(section367Description(transfer({}))).toBe("Transfer (direct transfer)");
  });
});

describe("the text rules", () => {
  it("cites the paragraph of 1.721(c)-5 for terminations and successors", () => {
    expect(terminationDescription("Sale", "(b)(6)")).toBe("Sale (Regs. sec. 1.721(c)-5(b)(6))");
    expect(successorDescription("Contribution", "(c)(5)(i)")).toBe(
      "Contribution (Regs. sec. 1.721(c)-5(c)(5)(i))",
    );
  });

  it("prints a date MM/DD/YYYY and orders rows by date, keeping ties in order", () => {
    expect(printedDate("2025-04-01")).toBe("04/01/2025");
    const rows = [
      { date: "2025-08-18", id: "c" },
      { date: "2025-04-01", id: "a" },
      { date: "2025-04-01", id: "b" },
    ];
    expect(inDateOrder(rows).map((row) => row.id)).toEqual(["a", "b", "c"]);
  });
});
