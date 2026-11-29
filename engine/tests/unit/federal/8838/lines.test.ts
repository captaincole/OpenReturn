/*
 * Form 8838 pure rules: line 1's dates from the date of the transfer, item
 * 5a's date, item 5c's text, and the layout of items 5b and 5c over their rows.
 * The form has no published example with numbers; the tests use the words of
 * the instructions.
 */

import { describe, expect, it } from "vitest";
import {
  EXTENSION_TAX_YEARS,
  LINE_5B_ROW_CHARACTERS,
  LINE_5C_ROW_CHARACTERS,
  itemRowsOf,
  line1Of,
  minimumExpirationOf,
  taxYearEndedOf,
  transferDateText,
  transfereeText,
} from "../../../../src/federal/8838/lines.js";

const DECEMBER_31 = (year: string) => ({ month: "December", day: "31", year });

describe("Form 8838 line 1", () => {
  it('instructions, line 1: "for at least 8 tax years following the tax year of the transfer"', () => {
    // A 2025 transfer: the tax years 2026 to 2033 follow it, so the period runs to the close of 2033.
    expect(EXTENSION_TAX_YEARS).toBe(8);
    expect(line1Of("2025-03-14")).toEqual({
      kind: "dates",
      taxYearEnded: DECEMBER_31("2025"),
      expiration: DECEMBER_31("2033"),
    });
  });

  it("the first and the last day of 2025 give the same dates: the tax year of the transfer", () => {
    for (const date of ["2025-01-01", "2025-12-31"]) {
      expect(line1Of(date)).toEqual(line1Of("2025-03-14"));
      expect(taxYearEndedOf(date)).toEqual({ year: 2025, month: 12, day: 31 });
      expect(minimumExpirationOf(date)).toEqual({ year: 2033, month: 12, day: 31 });
    }
  });

  it("a later date the taxpayer agrees to prints instead; the minimum itself prints", () => {
    expect(line1Of("2025-03-14", "2034-06-05")).toMatchObject({
      kind: "dates",
      expiration: { month: "June", day: "5", year: "2034" },
    });
    expect(line1Of("2025-03-14", "2033-12-31")).toMatchObject({
      expiration: DECEMBER_31("2033"),
    });
  });

  it("a stated date one day short of the minimum is refused; the tax year ended stays", () => {
    expect(line1Of("2025-03-14", "2033-12-30")).toEqual({
      kind: "before_minimum",
      taxYearEnded: DECEMBER_31("2025"),
      minimum: DECEMBER_31("2033"),
    });
    expect(line1Of("2025-03-14", "2030-12-31").kind).toBe("before_minimum");
  });

  it("a transfer in another year is not this return's agreement", () => {
    expect(line1Of("2024-11-02")).toEqual({ kind: "other_year", transferYear: 2024 });
    expect(line1Of("2026-01-01")).toEqual({ kind: "other_year", transferYear: 2026 });
  });
});

describe("Form 8838 item 5", () => {
  it("5a prints the date as MM/DD/YYYY", () => {
    expect(transferDateText("2025-03-14")).toBe("03/14/2025");
  });

  it('5c: the name, then the identifying number "if any"', () => {
    expect(transfereeText("Harrowmere Sensing plc", "EIN 98-0008838")).toBe(
      "Harrowmere Sensing plc, EIN 98-0008838",
    );
    expect(transfereeText("Harrowmere Sensing plc")).toBe("Harrowmere Sensing plc");
  });

  it("the rows: 5b has five, 5c three; the first row of each is shorter", () => {
    expect(LINE_5B_ROW_CHARACTERS).toHaveLength(5);
    expect(LINE_5C_ROW_CHARACTERS).toHaveLength(3);
    expect(LINE_5B_ROW_CHARACTERS[0]).toBeLessThan(LINE_5B_ROW_CHARACTERS[1]);
    expect(LINE_5C_ROW_CHARACTERS[0]).toBeLessThan(LINE_5C_ROW_CHARACTERS[1]);
  });

  it("words fill a row up to its width, then the next; no row is wider than its box", () => {
    const text = Array.from({ length: 40 }, (_, index) => `word${index}`).join(" ");
    const laid = itemRowsOf(text, LINE_5B_ROW_CHARACTERS);
    expect(laid.kind).toBe("rows");
    if (laid.kind !== "rows") return;
    laid.rows.forEach((row, index) => {
      expect(row.length).toBeLessThanOrEqual(LINE_5B_ROW_CHARACTERS[index]);
    });
    expect(laid.rows.join(" ")).toBe(text);
  });

  it("a line break starts a new row; an empty paragraph takes none", () => {
    expect(itemRowsOf("100 shares\n\n200 shares", LINE_5C_ROW_CHARACTERS)).toEqual({
      kind: "rows",
      rows: ["100 shares", "200 shares"],
    });
  });

  it("a word longer than a row is cut at the row's width", () => {
    const long = "x".repeat(70);
    expect(itemRowsOf(long, LINE_5C_ROW_CHARACTERS)).toEqual({
      kind: "rows",
      rows: ["x".repeat(65), "x".repeat(5)],
    });
  });

  it("text that needs more rows than the item has is an overflow with the count", () => {
    const four = "a\nb\nc\nd";
    expect(itemRowsOf(four, LINE_5C_ROW_CHARACTERS)).toEqual({ kind: "overflow", rowsNeeded: 4 });
    expect(itemRowsOf("a\nb\nc", LINE_5C_ROW_CHARACTERS).kind).toBe("rows");
  });
});
