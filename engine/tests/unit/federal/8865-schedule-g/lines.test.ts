/*
 * Schedule G (Form 8865) arithmetic. The published examples are the
 * regulations' (26 CFR 1.721(c)-7(b)); the instructions have none with numbers.
 */

import { describe, expect, it } from "vitest";
import type { ScheduleGProperty, ScheduleGShares } from "../../../../src/facts/index.js";
import {
  ADDITIONAL_STATEMENT_TEXT,
  builtInGain,
  differenceDecrease,
  eventOccurred,
  filingYearBoxes,
  inLineOrder,
  lineOfProperty,
  partIITotals,
  partVIRows,
  propertyLines,
  remainingAtEnd,
  statementLine,
} from "../../../../src/federal/8865-schedule-g/lines.js";

const MILLION = 1_000_000;
const shares = (usTransferor: number, relatedForeignPartners: number): ScheduleGShares => ({
  usTransferor,
  relatedDomesticPartners: 0,
  relatedForeignPartners,
});
const none = { book: 0, tax: 0 };

const property = (overrides: Partial<ScheduleGProperty> = {}): ScheduleGProperty => ({
  contributionYear: 2025,
  description: "Patent",
  section197f9: false,
  effectivelyConnected: false,
  fairMarketValue: 1000,
  basis: 400,
  remedialIncome: 0,
  shares: {
    income: shares(60, 30),
    gain: shares(60, 30),
    deduction: shares(60, 30),
    loss: shares(60, 30),
  },
  allocatedToTransferor: { income: none, gain: none, deduction: none, loss: none },
  ...overrides,
});

describe("Example 6 of 26 CFR 1.721(c)-7(b) (cfr-26-2025::sec::s1.721(c)-7::b-6-ii)", () => {
  // IP: book value $600 million, tax basis $0, amortized $40 million a year for book, none for tax.
  const ip = property({
    description: "Intellectual property",
    recoveryPeriod: "15 years",
    section197f9: true,
    fairMarketValue: 600 * MILLION,
    basis: 0,
    costRecovery: { book: 40 * MILLION, tax: 0 },
    remedialIncome: 16 * MILLION,
    allocatedToTransferor: {
      income: { book: 0, tax: 16 * MILLION },
      gain: none,
      deduction: { book: 24 * MILLION, tax: 0 },
      loss: none,
    },
  });

  it("year 1: built-in gain $600 million, remaining $560 million at the end, remedial income $16 million", () => {
    const lines = propertyLines(ip);
    expect(lines.builtInGain).toBe(600 * MILLION);
    expect(lines.remainingAtStart).toBe(600 * MILLION);
    expect(lines.remainingAtEnd).toBe(560 * MILLION);
    expect(lines.remedialIncome).toBe(16 * MILLION);
    expect(lines.allocated.deduction).toEqual({ book: 24 * MILLION, tax: 0 });
  });

  it("year 15: the last $40 million of book amortization leaves no remaining built-in gain", () => {
    const year15 = property({
      ...ip,
      contributionYear: 2011,
      remainingGainAtStart: 40 * MILLION,
    });
    expect(propertyLines(year15).remainingAtEnd).toBe(0);
  });

  it("15 years of $40 million take the whole $600 million into account", () => {
    let remaining = 600 * MILLION;
    for (let year = 1; year <= 15; year += 1) {
      remaining = remainingAtEnd(remaining, differenceDecrease(ip.costRecovery), 0, 0, false);
    }
    expect(remaining).toBe(0);
  });
});

describe("Example 3 of 26 CFR 1.721(c)-7(b) (cfr-26-2025::sec::s1.721(c)-7::b-3-iv-A)", () => {
  it("book amortization $24 million less tax amortization $6 million: the difference falls $18 million", () => {
    expect(differenceDecrease({ book: 24 * MILLION, tax: 6 * MILLION })).toBe(18 * MILLION);
    expect(builtInGain(300 * MILLION, 30 * MILLION)).toBe(270 * MILLION);
    expect(remainingAtEnd(270 * MILLION, 18 * MILLION, undefined, undefined, false)).toBe(
      252 * MILLION,
    );
  });
});

describe("Part II column (b), limits", () => {
  it("an increase in the book-tax difference reduces nothing", () => {
    expect(differenceDecrease({ book: 100, tax: 300 })).toBe(0);
    expect(differenceDecrease(undefined)).toBe(0);
  });

  it("gains recognized reduce it, and it never goes below 0", () => {
    expect(remainingAtEnd(1000, 100, 200, 50, false)).toBe(650);
    expect(remainingAtEnd(1000, 100, 2000, undefined, false)).toBe(0);
  });

  it("is 0 when the gain deferral method stops applying", () => {
    expect(remainingAtEnd(1000, 0, undefined, 300, true)).toBe(0);
  });

  it("is 0 after a termination event or a section 367 transfer, with no deferralEnds (s1.721(c)-5::b-1, ::e)", () => {
    const land = { fairMarketValue: 600000, basis: 250000 };
    expect(propertyLines(property({ ...land, events: { termination: true } })).remainingAtEnd).toBe(
      0,
    );
    const moved = property({
      ...land,
      events: { section367Transfer: true },
      section367Gain: 87500,
    });
    expect(propertyLines(moved).remainingAtEnd).toBe(0);
    // A partial acceleration event alone does not end the method.
    const partial = property({ ...land, events: { acceleration: true }, accelerationGain: 50000 });
    expect(propertyLines(partial).remainingAtEnd).toBe(300000);
  });

  it("keeps the part of the remaining built-in gain that belongs to the interest kept (s1.721(c)-5::f)", () => {
    const warehouse = property({
      contributionYear: 2024,
      fairMarketValue: 900000,
      basis: 450000,
      recoveryPeriod: "39 years",
      remainingGainAtStart: 440385,
      costRecovery: { book: 23077, tax: 11538 },
    });
    expect(propertyLines(warehouse).remainingAtEnd).toBe(428846);
    const sold = { ...warehouse, events: { taxDisposition: true }, interestDisposedPercent: 10 };
    // 428,846 × 90% = 385,961.40.
    expect(propertyLines(sold).remainingAtEnd).toBe(385961);
    // Without column 7(d) a stated percentage changes nothing.
    expect(propertyLines({ ...warehouse, interestDisposedPercent: 10 }).remainingAtEnd).toBe(
      428846,
    );
  });

  it("ignores accelerationGain and section367Gain when their event checkboxes are unchecked (8865-schedule-g-F3)", () => {
    const unchecked = property({
      fairMarketValue: 600000,
      basis: 250000,
      accelerationGain: 50000,
      section367Gain: 25000,
    });
    const lines = propertyLines(unchecked);
    expect(lines.accelerationGain).toBeUndefined();
    expect(lines.section367Gain).toBeUndefined();
    expect(lines.remainingAtEnd).toBe(350000);
  });

  it("subtracts the full positive section 734 basis adjustment rather than only section-731-reduced accelerationGain (8865-schedule-g-F11)", () => {
    const land = property({
      contributionYear: 2023,
      fairMarketValue: 900000,
      basis: 600000,
      remainingGainAtStart: 290000,
      costRecovery: { book: 60000, tax: 40000 },
      events: { acceleration: true },
      accelerationGain: 83250,
      section734BasisAdjustment: 95500,
      deferralEnds: false,
    });
    const lines = propertyLines(land);
    expect(lines.accelerationGain).toBe(83250);
    // 290,000 - 20,000 - max(83,250, 95,500) = 174,500
    expect(lines.remainingAtEnd).toBe(174500);
  });

  it("property contributed this year starts at its built-in gain; earlier property at the stated amount", () => {
    expect(propertyLines(property({ remainingGainAtStart: 99 })).remainingAtStart).toBe(600);
    const earlier = property({ contributionYear: 2024, remainingGainAtStart: 550.5 });
    expect(propertyLines(earlier).remainingAtStart).toBe(551);
  });

  it("rounds each amount to the dollar before the arithmetic", () => {
    const lines = propertyLines(property({ fairMarketValue: 1000.49, basis: 399.5 }));
    expect([lines.fairMarketValue, lines.basis, lines.builtInGain]).toEqual([1000, 400, 600]);
  });
});

describe("Line order and line 4a (general-instructions-2::b01, part-i-2::b01)", () => {
  const values = [300, 900, 500, 900, 100, 700];
  const properties = values.map((value, index) =>
    property({ description: `p${index}`, fairMarketValue: value, basis: 0 }),
  );

  it("lists in descending fair market value; equal values keep the order recorded", () => {
    expect(inLineOrder(properties).map((line) => line.description)).toEqual([
      "p1",
      "p3",
      "p5",
      "p2",
      "p0",
      "p4",
    ]);
  });

  it("line 4a adds the properties after line 4", () => {
    const withEvent = [...properties];
    withEvent[4] = property({
      description: "p4",
      fairMarketValue: 100,
      basis: 40,
      section197f9: true,
      events: { termination: true },
    });
    const line = statementLine(inLineOrder(withEvent));
    expect(line).toMatchObject({ count: 2, firstLine: 5, fairMarketValue: 400, basis: 40 });
    expect(line?.builtInGain).toBe(360);
    expect(line?.section197f9).toBe(true);
    expect(line?.events.termination).toBe(true);
    expect(line?.events.acceleration).toBe(false);
  });

  it("a property's line by its id follows the same order, lines 5 and later included", () => {
    const withIds = properties.map((each, index) => ({ ...each, id: `id${index}` }));
    expect(lineOfProperty(withIds, "id1")).toBe(1);
    expect(lineOfProperty(withIds, "id3")).toBe(2);
    expect(lineOfProperty(withIds, "id0")).toBe(5);
    expect(lineOfProperty(withIds, "id4")).toBe(6);
  });

  it("no line for an unknown id, or for an id two properties share", () => {
    const withIds = properties.map((each, index) => ({
      ...each,
      id: index < 2 ? "same" : `id${index}`,
    }));
    expect(lineOfProperty(withIds, "missing")).toBeUndefined();
    expect(lineOfProperty(withIds, "same")).toBeUndefined();
    expect(lineOfProperty(properties, "id1")).toBeUndefined();
  });

  it("no line 4a with four or fewer properties", () => {
    expect(statementLine(inLineOrder(properties.slice(0, 4)))).toBeUndefined();
  });

  it("the Part II totals equal the sum of every line, line 5 and later included", () => {
    const lines = inLineOrder(properties);
    const totals = partIITotals(lines);
    expect(totals.remainingAtStart).toBe(3400);
    expect(totals.remainingAtEnd).toBe(
      lines.reduce((total, line) => total + line.remainingAtEnd, 0),
    );
    expect(totals.accelerationGain).toBeUndefined();
    expect(
      partIITotals(
        inLineOrder([property({ events: { acceleration: true }, accelerationGain: 25 })]),
      ).accelerationGain,
    ).toBe(25);
  });
});

describe("Filing year, Part V and Part VI", () => {
  it("checks one or both filing year boxes (filing-year::b01)", () => {
    expect(filingYearBoxes([property()])).toEqual({
      contributionYear: true,
      annualReporting: false,
    });
    expect(filingYearBoxes([property({ contributionYear: 2022 })])).toEqual({
      contributionYear: false,
      annualReporting: true,
    });
    expect(filingYearBoxes([property(), property({ contributionYear: 2022 })])).toEqual({
      contributionYear: true,
      annualReporting: true,
    });
  });

  it("a Part V line is 'Yes' when any property's column 7 box is checked", () => {
    const lines = inLineOrder([property(), property({ events: { successor: true } })]);
    expect(eventOccurred(lines, "successor")).toBe(true);
    expect(eventOccurred(lines, "acceleration")).toBe(false);
  });

  it("Part VI puts the statement sentence first and joins the rest on the last row", () => {
    expect(partVIRows({ supplementalInformation: ["a", " ", "b"] }, false)).toEqual(["a", "b"]);
    expect(partVIRows({ supplementalInformation: ["a", "b", "c"] }, true)).toEqual([
      ADDITIONAL_STATEMENT_TEXT,
      "a",
      "b; c",
    ]);
    expect(partVIRows({}, false)).toEqual([]);
  });
});
