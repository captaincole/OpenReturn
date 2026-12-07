/* Schedule O (Form 5471): the pure rules of lines.ts. */

import { describe, expect, it } from "vitest";
import {
  lookbackStart,
  reorganizationDateToList,
  scheduleOParts,
  wholeDollars,
  wholeShares,
} from "../../../../src/federal/5471-schedule-o/lines.js";

const isGap = (value: unknown) =>
  (value as { unsupported?: boolean } | undefined)?.unsupported === true;

describe("which parts a category completes (irs-5471-inst-2025::sec::schedule-o::b01)", () => {
  it("Category 2 completes Part I only", () => {
    expect(scheduleOParts(["2"], false)).toEqual({ partI: true, partII: false });
  });
  it("Category 3 completes Part II only", () => {
    expect(scheduleOParts(["3"], false)).toEqual({ partI: false, partII: true });
  });
  it("Categories 2 and 3 complete both parts", () => {
    expect(scheduleOParts(["2", "3"], false)).toEqual({ partI: true, partII: true });
  });
  it("Categories 1a, 4, 5a, 5b and 5c complete neither", () => {
    expect(scheduleOParts(["1a", "4", "5a", "5b", "5c"], false)).toEqual({
      partI: false,
      partII: false,
    });
  });
  it("a dormant corporation's summary filing completes neither (::dormant-foreign-corporations::b01)", () => {
    expect(scheduleOParts(["2", "3"], true)).toEqual({ partI: false, partII: false });
    expect(scheduleOParts(["4", "5a"], true, true)).toEqual({ partI: false, partII: false });
  });
  it("Item D final return requires Part II even outside Categories 2 and 3 (5471-F1, ::item-d-final-year::b01)", () => {
    expect(scheduleOParts(["4", "5a"], false, true)).toEqual({ partI: false, partII: true });
    expect(scheduleOParts(["2"], false, true)).toEqual({ partI: true, partII: true });
  });
});

describe("amounts in whole U.S. dollars", () => {
  it("a dollar amount rounds to the nearest dollar", () => {
    expect(wholeDollars(61500.49, undefined, "2025-09-22")).toBe(61500);
    expect(wholeDollars(61500.5, "USD", "2025-09-22")).toBe(61501);
  });
  it("a gift is 0", () => {
    expect(wholeDollars(0, undefined, "2025-07-01")).toBe(0);
  });
  it("a euro amount takes the H.10 rate of its day: 84,000 x 1.0872 = 91,324.80", () => {
    expect(wholeDollars(84000, "EUR", "2025-03-14")).toBe(91325);
  });
  it("a currency with no rate is a gap", () => {
    expect(isGap(wholeDollars(1000, "PTE", "2025-03-14"))).toBe(true);
  });
  it("share counts are whole shares", () => {
    expect(wholeShares(5000)).toBe(5000);
    expect(wholeShares(undefined)).toBeUndefined();
  });
});

describe("Section F item (b) (::section-f-additional-information::b01)", () => {
  const END = "2025-12-31";
  it("the look-back is the 4 years that end with the period", () => {
    expect(lookbackStart(END)).toBe("2021-12-31");
  });
  it("lists the most recent date", () => {
    expect(reorganizationDateToList(["2023-02-01", "2024-06-30"], [], END)).toBe("2024-06-30");
  });
  it("skips a date reported in Section E for the one before it", () => {
    expect(reorganizationDateToList(["2025-05-15", "2023-02-01"], ["2025-05-15"], END)).toBe(
      "2023-02-01",
    );
  });
  it("lists nothing when the only earlier date is more than 4 years back", () => {
    expect(
      reorganizationDateToList(["2025-05-15", "2021-12-31"], ["2025-05-15"], END),
    ).toBeUndefined();
  });
  it("the first day of the 4 years counts", () => {
    expect(reorganizationDateToList(["2022-01-01"], [], END)).toBe("2022-01-01");
  });
  it("a date after the period does not count", () => {
    expect(reorganizationDateToList(["2026-02-01"], [], END)).toBeUndefined();
  });
  it("no reorganization lists nothing", () => {
    expect(reorganizationDateToList([], [], END)).toBeUndefined();
  });
});
