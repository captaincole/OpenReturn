/*
 * Form 8275 layout (federal/8275/lines.ts): what fits in Parts I and II and
 * what goes to Part IV. The form has no arithmetic and the instructions have
 * no example with numbers; the tests check the stated rules and the edges.
 */

import { describe, expect, it } from "vitest";
import { datePartsOf, nineDigitsOf } from "../../../../src/facts/index.js";
import {
  COLUMN_C_ROW_CHARACTERS,
  PART_IV_ROWS,
  PART_IV_ROW_CHARACTERS,
  SHORT_COLUMNS,
  amountText,
  columnCOf,
  dateBoxesOf,
  fitRows,
  partIIRowOf,
  partIVOf,
  partIVParagraphs,
  shortColumnOf,
  wrapRows,
  type Item,
} from "../../../../src/federal/8275/lines.js";

const item = (fields: Item = {}): Item => ({
  item: "Item",
  description: "Description",
  formOrSchedule: "Schedule 1",
  line: "8z",
  amount: 100,
  explanation: "Explanation.",
  ...fields,
});

const text = (length: number) => "x".repeat(length);

describe("Form 8275 instructions, Part I column examples (irs-8275-inst-2025::sec::part-i::b01)", () => {
  it("entertainment expenses: column (b) names the item, column (c) lists its parts", () => {
    const entertainment = item({
      item: "Entertainment expenses",
      description: "theater tickets, catering expenses, and banquet hall rentals",
    });
    // 22 characters do not fit column (b) (18); the column points to Part IV.
    expect(shortColumnOf(entertainment, "b")).toBe("See Part IV");
    expect(columnCOf(entertainment)).toBe(
      "theater tickets, catering expenses, and\nbanquet hall rentals",
    );
    expect(partIVParagraphs([entertainment], [0])).toEqual([
      "Part I, line 1, column (b): Entertainment expenses",
    ]);
  });
});

describe("Form 8275 one-line columns", () => {
  it("a text of exactly the column's width prints; one character more points to Part IV", () => {
    for (const column of ["a", "b", "d"] as const) {
      const { characters } = SHORT_COLUMNS[column];
      const field = { a: "authority", b: "item", d: "formOrSchedule" }[column];
      expect(shortColumnOf(item({ [field]: text(characters) }), column)).toBe(text(characters));
      expect(shortColumnOf(item({ [field]: text(characters + 1) }), column)).toBe("See Part IV");
    }
  });

  it("column (e) holds 3 characters; a longer line number prints IV", () => {
    expect(shortColumnOf(item({ line: "24z" }), "e")).toBe("24z");
    expect(shortColumnOf(item({ line: "16(1)" }), "e")).toBe("IV");
    expect(partIVParagraphs([item({ line: "16(1)" })], [0])).toEqual([
      "Part I, line 1, column (e): 16(1)",
    ]);
  });

  it("a column not stated is blank", () => {
    expect(shortColumnOf(item({ authority: undefined }), "a")).toBeUndefined();
  });
});

describe("Form 8275 rows", () => {
  it("column (c) takes two rows; the rest continues in Part IV", () => {
    const words = Array.from({ length: 30 }, (_, index) => `word${index + 1}`).join(" ");
    const cell = columnCOf(item({ description: words }))!;
    const [first, second] = cell.split("\n");
    expect(first.length).toBeLessThanOrEqual(COLUMN_C_ROW_CHARACTERS);
    expect(second.length).toBeLessThanOrEqual(COLUMN_C_ROW_CHARACTERS);
    const [paragraph] = partIVParagraphs([item({ description: words })], [0]);
    expect(paragraph.startsWith("Part I, line 1, column (c), continued: ")).toBe(true);
    // Every word prints once: in the cell or in Part IV.
    const printed = `${cell.replaceAll("\n", " ")} ${paragraph.split(": ")[1]}`;
    expect(printed).toBe(words);
  });

  it("Part II fills three rows, then continues in Part IV", () => {
    const long = Array.from({ length: 80 }, () => "word").join(" ");
    expect(partIIRowOf(item({ explanation: long }), 1)?.length).toBeLessThanOrEqual(115);
    expect(partIIRowOf(item({ explanation: long }), 3)).toBeDefined();
    const paragraphs = partIVParagraphs([item({ explanation: long })], [0]);
    expect(paragraphs).toHaveLength(1);
    expect(paragraphs[0].startsWith("Part II, line 1, continued: word")).toBe(true);
  });

  it("a short explanation leaves rows 2 and 3 blank and sends nothing to Part IV", () => {
    expect(partIIRowOf(item(), 1)).toBe("Explanation.");
    expect(partIIRowOf(item(), 2)).toBeUndefined();
    expect(partIVParagraphs([item()], [0])).toEqual([]);
  });

  it("a line break starts a new row; a word longer than a row is cut", () => {
    expect(wrapRows("one\ntwo", () => 10)).toEqual(["one", "two"]);
    expect(wrapRows("abcdefghij", () => 4)).toEqual(["abcd", "efgh", "ij"]);
    expect(fitRows("aa bb cc", [2, 2])).toEqual({ rows: ["aa", "bb"], rest: "cc" });
  });
});

describe("Form 8275 Part IV", () => {
  const seven = Array.from({ length: 7 }, (_, index) => item({ item: `Item ${index + 1}` }));

  it("an item after line 6 is written out with its column letters, (a) left out when blank", () => {
    expect(partIVParagraphs(seven, [0, 0, 0, 0, 0, 0, 1234])).toEqual([
      "Part I, line 7: (b) Item 7; (c) Description; (d) Schedule 1; (e) 8z; (f) 1,234",
      "Part II, line 7: Explanation.",
    ]);
  });

  it("Part I paragraphs come before Part II paragraphs", () => {
    const items = [...seven];
    items[0] = item({ item: "Entertainment expenses" });
    const paragraphs = partIVParagraphs(items, [0, 0, 0, 0, 0, 0, 5]);
    expect(paragraphs.map((paragraph) => paragraph.split(":")[0])).toEqual([
      "Part I, line 1, column (b)",
      "Part I, line 7",
      "Part II, line 7",
    ]);
  });

  it("a negative amount prints in parentheses", () => {
    expect(amountText(-2500)).toBe("(2,500)");
    expect(amountText(0)).toBe("0");
  });

  it("27 rows fit; a 28th makes the part an overflow", () => {
    // Each item after line 6 takes two rows (its Part I line and its Part II line).
    const items = (later: number) => Array.from({ length: 6 + later }, () => item());
    const amounts = (later: number) => Array(6 + later).fill(0);
    const withOverflow = (later: number) => {
      const list = items(later);
      list[0] = item({ item: "Entertainment expenses" }); // one more row
      return list;
    };
    const edge = partIVOf(withOverflow(13), amounts(13));
    expect(edge.kind === "rows" && edge.rows.length).toBe(PART_IV_ROWS);
    expect(partIVOf(items(14), amounts(14))).toEqual({ kind: "overflow", rowsNeeded: 28 });
    // A paragraph longer than a row takes as many rows as it needs.
    const long = item({ explanation: text(PART_IV_ROW_CHARACTERS) });
    const twoRows = partIVOf([...items(0), long], amounts(1));
    expect(twoRows.kind === "rows" && twoRows.rows.length).toBe(3);
  });
});

describe("Form 8275 Part III and the identifying numbers", () => {
  it("a tax year date splits into its boxes; a malformed date is blank", () => {
    expect(dateBoxesOf(datePartsOf("2024-11-01"))).toEqual({
      month: "11",
      day: "01",
      year: "2024",
    });
    expect(datePartsOf("11/01/2024")).toBeUndefined();
    expect(datePartsOf("2024-1-01")).toBeUndefined();
  });

  it("an EIN keeps its 9 digits, with or without the dash", () => {
    expect(nineDigitsOf("00-0008275")).toBe("000008275");
    expect(nineDigitsOf("000008275")).toBe("000008275");
    expect(nineDigitsOf("00-00082")).toBeUndefined();
    expect(nineDigitsOf("AB-0008275")).toBeUndefined();
  });
});
