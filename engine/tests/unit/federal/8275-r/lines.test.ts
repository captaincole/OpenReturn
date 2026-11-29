/*
 * Form 8275-R layout (federal/8275-r/lines.ts). The form has no published
 * example with numbers (irs-8275r-inst-2025): these are limit tests of the
 * Part IV rule, "Use Part IV on page 2 if you need more space for Parts I
 * and/or II. Include the corresponding part and line number from page 1"
 * (specific-instructions::b01).
 */

import { describe, expect, it } from "vitest";
import {
  COLUMN_A_CHARACTERS,
  COLUMN_C_CHARACTERS,
  FULL_ROW_CHARACTERS,
  PART_IV_ROWS,
  SEE_PART_IV,
  dateBoxes,
  entityNameAndAddress,
  fitText,
  layOut,
  partIVOf,
  rowsOf,
  type LayoutItem,
} from "../../../../src/federal/8275-r/lines.js";

const item = (fields: Partial<LayoutItem> = {}): LayoutItem => ({
  regulationSection: "1.274-2(a)",
  itemName: "Meals",
  description: "Client lunches",
  formOrSchedule: "Sch C",
  lineNumber: "24b",
  amount: 1200,
  explanation: "The facts. Why the regulation is invalid.",
  ...fields,
});

describe("fitText", () => {
  it("fills each row with whole words and returns the rest", () => {
    expect(fitText("one two three four", [7, 7])).toEqual({
      rows: ["one two", "three"],
      rest: "four",
    });
  });

  it("starts a new row at a line break and drops empty paragraphs", () => {
    expect(fitText("first\n\nsecond", [20, 20, 20])).toEqual({
      rows: ["first", "second"],
      rest: "",
    });
  });

  it("cuts a word longer than a whole row", () => {
    expect(fitText("abcdefghij", [4, 4])).toEqual({ rows: ["abcd", "efgh"], rest: "ij" });
  });

  it("a break where the rows end leaves no break at the start of the rest", () => {
    expect(fitText("one\ntwo", [5])).toEqual({ rows: ["one"], rest: "two" });
  });

  it("blank text prints nothing", () => {
    expect(fitText("  \t ", [10])).toEqual({ rows: [], rest: "" });
    expect(rowsOf("   ", 10)).toEqual([]);
  });

  it("no row is wider than its width, and the words are all kept", () => {
    const text = "Regulations section 1.469-5T(e)(2) lets a limited partner materially participate";
    const rows = rowsOf(text, 20);
    for (const row of rows) expect(row.length).toBeLessThanOrEqual(20);
    expect(rows.join(" ")).toBe(text);
  });
});

describe("Parts I and II", () => {
  it("an item that fits prints on its line and leaves Part IV empty", () => {
    const layout = layOut([item()]);
    expect(layout.lines[0]).toEqual({
      columnA: "1.274-2(a)",
      columnB: "Meals",
      columnC: ["Client lunches"],
      columnD: "Sch C",
      columnE: "24b",
      amount: 1200,
      explanation: ["The facts. Why the regulation is invalid."],
    });
    expect(layout.partIV).toEqual({ kind: "rows", rows: [] });
  });

  it("a citation longer than column (a) goes to Part IV whole, and the box says so", () => {
    const citation = "1.163-9T(b)(2)(i)(A)";
    expect(citation.length).toBeGreaterThan(COLUMN_A_CHARACTERS);
    const layout = layOut([item({ regulationSection: citation })]);
    expect(layout.lines[0]?.columnA).toBe(SEE_PART_IV);
    expect(layout.partIV).toEqual({
      kind: "rows",
      rows: [`Part I, line 1, column (a): ${citation}`],
    });
  });

  it("a citation of exactly 19 characters fits", () => {
    const citation = "1.482-7(d)(1)(iii)x";
    expect(citation.length).toBe(COLUMN_A_CHARACTERS);
    expect(layOut([item({ regulationSection: citation })]).lines[0]?.columnA).toBe(citation);
  });

  it("column (e) too narrow for the note prints what fits; Part IV has the whole", () => {
    const layout = layOut([item({ lineNumber: "Part V" })]);
    expect(layout.lines[0]?.columnE).toBe("Part");
    expect(layout.partIV).toMatchObject({ rows: ["Part I, line 1, column (e): Part V"] });
  });

  it("column (c) holds two rows; the rest continues in Part IV", () => {
    const words = Array.from({ length: 30 }, (_, index) => `word${index + 1}`).join(" ");
    const layout = layOut([item({ description: words })]);
    const [first, second] = layout.lines[0]!.columnC;
    expect(first!.length).toBeLessThanOrEqual(COLUMN_C_CHARACTERS);
    expect(second!.length).toBeLessThanOrEqual(COLUMN_C_CHARACTERS);
    const continued = layout.partIV.kind === "rows" ? layout.partIV.rows.join(" ") : "";
    expect(continued.startsWith("Part I, line 1, column (c) (continued): ")).toBe(true);
    expect(`${first} ${second} ${continued.split(": ")[1]}`).toBe(words);
  });

  it("Part II holds three rows; the rest continues in Part IV after Part I's entries", () => {
    const long = Array.from({ length: 80 }, (_, index) => `fact${index + 1}`).join(" ");
    const layout = layOut([item({ explanation: long }), item({ itemName: "A name too long" })]);
    expect(layout.lines[0]?.explanation).toHaveLength(3);
    const rows = layout.partIV.kind === "rows" ? layout.partIV.rows : [];
    expect(rows[0]).toBe("Part I, line 2, column (b): A name too long");
    expect(rows[1]?.startsWith("Part II, line 1 (continued): ")).toBe(true);
  });
});

describe("more than six items", () => {
  const seven = Array.from({ length: 7 }, (_, index) =>
    item({ itemName: `Item ${index + 1}`, amount: 1000 * (index + 1) }),
  );

  it("lines 1 to 6 hold the first six; the seventh is Part I, line 7 and Part II, line 7", () => {
    const layout = layOut(seven);
    expect(layout.lines).toHaveLength(6);
    expect(layout.partIV).toEqual({
      kind: "rows",
      rows: [
        "Part I, line 7: (a) 1.274-2(a); (b) Item 7; (c) Client lunches; (d) Sch C; (e) 24b; (f) 7,000",
        "Part II, line 7: The facts. Why the regulation is invalid.",
      ],
    });
  });

  it("a later item with no amount yet leaves (f) out", () => {
    const layout = layOut([...seven.slice(0, 6), item({ amount: undefined })]);
    const rows = layout.partIV.kind === "rows" ? layout.partIV.rows : [];
    expect(rows[0]).toBe(
      "Part I, line 7: (a) 1.274-2(a); (b) Meals; (c) Client lunches; (d) Sch C; (e) 24b",
    );
  });
});

describe("Part IV limit", () => {
  const entry = (rows: number) => ({
    label: "Part II, line 1 (continued):",
    text: "x".repeat(FULL_ROW_CHARACTERS * rows - 30),
  });

  it(`${PART_IV_ROWS} rows print; one more needs a continuation sheet`, () => {
    const full = partIVOf(Array.from({ length: PART_IV_ROWS }, () => entry(1)));
    expect(full.kind).toBe("rows");
    const over = partIVOf(Array.from({ length: PART_IV_ROWS + 1 }, () => entry(1)));
    expect(over).toEqual({ kind: "overflow", rowsNeeded: PART_IV_ROWS + 1 });
  });

  it("each entry starts a new row", () => {
    const rows = partIVOf([
      { label: "Part I, line 1, column (a):", text: "a" },
      { label: "Part I, line 2, column (a):", text: "b" },
    ]);
    expect(rows).toEqual({
      kind: "rows",
      rows: ["Part I, line 1, column (a): a", "Part I, line 2, column (a): b"],
    });
  });
});

describe("Part III", () => {
  it("line 1 is the name over the address", () => {
    expect(entityNameAndAddress("Brazos LP", "1 Main St\nWaco, TX 76706")).toBe(
      "Brazos LP\n1 Main St\nWaco, TX 76706",
    );
  });

  it("line 3 splits a date into month, day and year", () => {
    expect(dateBoxes("2025-07-01")).toEqual({ month: "07", day: "01", year: "2025" });
  });
});
