/*
 * Form 7204's pure rules (federal/7204/lines.ts). The instructions publish no
 * example with numbers; the line 6c tests follow the format they spell out
 * (irs-7204-inst-2025::sec::line-6c::b01).
 */

import { describe, expect, it } from "vitest";
import {
  DESCRIPTION_ROW_CHARACTERS,
  REFERENCE_YEAR_MONTH,
  TAX_YEAR_END,
  cityLine,
  isRemittanceDate,
  isValidReferenceId,
  line6aOf,
  line6eDates,
  line6eTotal,
  localAmountText,
  reasonBoxes,
  referenceCounters,
  referenceIdOf,
  rowsOf,
  streetLine,
} from "../../../../src/federal/7204/lines.js";

describe("Form 7204 line 1", () => {
  it("is the calendar 2025 year end", () => {
    expect(TAX_YEAR_END).toEqual({ month: "12", day: "31", year: "2025" });
  });
});

describe("Form 7204 line 6c (irs-7204-inst-2025::sec::line-6c::b01)", () => {
  it("is 12 characters: year and month of line 1, the country code, a four-digit counter", () => {
    const id = referenceIdOf("GM", 1);
    expect(id).toBe("202512GM0001");
    expect(id).toHaveLength(12);
    expect(id.slice(0, 6)).toBe(REFERENCE_YEAR_MONTH);
  });

  it("counts the contested taxes of one country from 0001, each country on its own", () => {
    expect(referenceCounters(["GM", "JA", "GM", "GM", "JA"])).toEqual([1, 1, 2, 3, 2]);
    expect(referenceIdOf("GM", 12)).toBe("202512GM0012");
  });

  it("skips a counter whose reference ID is stated on another contested tax", () => {
    expect(referenceCounters(["GM", "GM", "JA"], new Set(["202512GM0001"]))).toEqual([2, 3, 1]);
  });

  it("stated reference IDs must be 1 to 12 ASCII alphanumeric characters (irs-7204-inst-2025::sec::line-6c::b01, b02)", () => {
    expect(isValidReferenceId("202512GM0001")).toBe(true);
    expect(isValidReferenceId("A")).toBe(true);
    expect(isValidReferenceId("Abc123XYZ789")).toBe(true);
    expect(isValidReferenceId("")).toBe(false);
    expect(isValidReferenceId("202512GM00001")).toBe(false);
    expect(isValidReferenceId("202512-GM-01")).toBe(false);
    expect(isValidReferenceId("202512 GM001")).toBe(false);
    expect(isValidReferenceId(" 202512GM001")).toBe(false);
    expect(isValidReferenceId("202512GM001é")).toBe(false);
    expect(isValidReferenceId(undefined)).toBe(false);
  });

  it("no contested tax gives no counter", () => {
    expect(referenceCounters([])).toEqual([]);
  });
});

describe("Form 7204 line 6a rows", () => {
  const word = (length: number) => "x".repeat(length);

  it("a short description is one row", () => {
    expect(line6aOf("Audit appeal")).toEqual({ kind: "rows", rows: ["Audit appeal"] });
  });

  it("a row holds exactly its width; one more character starts row 2", () => {
    const full = `${word(50)} ${word(DESCRIPTION_ROW_CHARACTERS - 51)}`;
    expect(rowsOf(full, DESCRIPTION_ROW_CHARACTERS)).toEqual([full]);
    expect(rowsOf(`${full}y`, DESCRIPTION_ROW_CHARACTERS)).toHaveLength(2);
  });

  it("text that needs a third row is an overflow with the count", () => {
    const text = Array.from({ length: 30 }, () => word(9)).join(" ");
    expect(line6aOf(text)).toEqual({ kind: "overflow", rowsNeeded: 3 });
  });

  it("a word longer than a row is cut at the width", () => {
    expect(rowsOf(`ab ${word(12)}`, 5)).toEqual(["ab", "xxxxx", "xxxxx", "xx"]);
  });

  it("line breaks and runs of spaces are one break", () => {
    expect(rowsOf("a\n\nb  \t c", 20)).toEqual(["a b c"]);
  });
});

describe("Form 7204 line 6e", () => {
  it("dates are valid calendar mm/dd/yyyy only (irs-7204-face-2025::sec::face-page-1::b06)", () => {
    expect(isRemittanceDate("03/14/2025")).toBe(true);
    expect(isRemittanceDate("02/29/2024")).toBe(true);
    expect(isRemittanceDate("13/45/2025")).toBe(false);
    expect(isRemittanceDate("02/29/2025")).toBe(false);
    expect(isRemittanceDate("04/31/2025")).toBe(false);
    expect(isRemittanceDate("00/15/2025")).toBe(false);
    expect(isRemittanceDate(" 03/14/2025 ")).toBe(false);
    expect(isRemittanceDate("Various")).toBe(false);
    expect(isRemittanceDate("2025-03-14")).toBe(false);
    expect(isRemittanceDate("3/14/2025")).toBe(false);
    expect(isRemittanceDate(undefined)).toBe(false);
  });

  it("an amount in local currency keeps its cents", () => {
    expect(localAmountText(10000)).toBe("10,000.00");
    expect(localAmountText(1234.5)).toBe("1,234.50");
    expect(localAmountText(0.07)).toBe("0.07");
    expect(localAmountText(500000)).toBe("500,000.00");
  });

  it("the total is the sum of the remittances, with the currency", () => {
    const remittances = [
      { amount: 6000, date: "03/14/2025" },
      { amount: 4000.25, date: "09/15/2025" },
    ];
    expect(line6eTotal("EUR", remittances)).toBe("EUR 10,000.25");
    expect(line6eDates("EUR", remittances)).toBe(
      "Remitted 03/14/2025 (EUR 6,000.00); 09/15/2025 (EUR 4,000.25)",
    );
  });

  it("one remittance prints its date alone", () => {
    expect(line6eDates("JPY", [{ amount: 500000, date: "11/20/2025" }])).toBe(
      "Remitted 11/20/2025",
    );
  });

  /* Monthly remittances on the 15th, 1,000.00 each. */
  const monthly = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      amount: 1000,
      date: `${String(index + 1).padStart(2, "0")}/15/2025`,
    }));

  it("dates that do not fit with their amounts print alone in the one row", () => {
    expect(line6eDates("EUR", monthly(4))).toBe(
      "Remitted 01/15/2025, 02/15/2025, 03/15/2025, 04/15/2025",
    );
  });

  it("dates that do not fit alone are no text (the binding makes it a gap)", () => {
    // Seven dates take 91 characters, eight take 103; the row holds 100.
    expect(line6eDates("EUR", monthly(7))).toBeDefined();
    expect(line6eDates("EUR", monthly(8))).toBeUndefined();
  });
});

describe("Form 7204 header", () => {
  it("checks one reason box: accrual with Form 1116 box (k), cash otherwise", () => {
    expect(reasonBoxes(true)).toEqual({ accrual: true });
    expect(reasonBoxes(false)).toEqual({ cash: true });
  });

  it("puts the unit number after the street (specific-instructions::b01)", () => {
    expect(streetLine("12 Pine St", "Unit 4")).toBe("12 Pine St Unit 4");
    expect(streetLine("12 Pine St", undefined)).toBe("12 Pine St");
    expect(streetLine(undefined, "Unit 4")).toBeUndefined();
  });

  it("the city line needs the city, state and ZIP", () => {
    expect(cityLine("Seattle", "WA", "98103")).toBe("Seattle, WA 98103");
    expect(cityLine("Seattle", undefined, "98103")).toBeUndefined();
  });
});
