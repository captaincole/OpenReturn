import { describe, expect, it } from "vitest";
import { boxesOf } from "../../../../src/mastra/documents/boxes";
import { layOut } from "../../../../src/mastra/documents/layout";
import { pageOf, type Print } from "./pages";

/* A page's words as text that keeps its lines and columns, and the boxes that its places give away. */

/* Two boxes side by side, labels small and values large, as a W-2 prints them. */
const twoBoxes = pageOf([
  [40, 100, 6, "b Employer identification number (EIN)"],
  [300, 100, 6, "1 Wages, tips, other compensation"],
  [42, 118, 9, "84-2917463"],
  [302, 118, 9, "148,500.00"],
]);

describe("layOut", () => {
  it("keeps lines and columns, one space in a phrase and two or more between phrases", () => {
    const { text } = layOut(twoBoxes);
    const [labels, values] = text.split("\n").filter(Boolean);
    expect(labels).toMatch(/^b Employer identification number \(EIN\) {2,}1 Wages, tips, other/);
    expect(values).toMatch(/^ *84-2917463 {2,}148,500\.00$/);
    expect(values.indexOf("148,500.00") - labels.indexOf("1 Wages")).toBeLessThanOrEqual(1);
  });

  it("keeps an amount in the row of its label, where the next column stands half a line lower", () => {
    const row = (left: number, line: number, name: string): Print[] => [
      [left, line, 8, `${name} Unrealized profit or (loss) on open contracts here`],
      [left + 240, line, 8, `${name}.50`],
    ];
    for (let top = 100; top < 101; top += 0.083) {
      const rows = Array.from({ length: 9 }, (_, at) => [
        ...row(20, top + 11 * at, `1${at}`),
        ...row(320, top + 11 * at + 4, `2${at}`),
      ]);
      const { text } = layOut(pageOf(rows.flat()));
      for (const line of text.split("\n").filter(Boolean)) {
        const [labels, amounts] = [/(\d\d) Unr/g, /(\d\d)\.50/g].map((each) =>
          [...line.matchAll(each)].map(([, name]) => name),
        );
        expect(amounts).toEqual(labels);
      }
    }
  });

  it("does not mix two lines that a brace beside them joins", () => {
    const { text } = layOut(
      pageOf([
        [40, 100, 8, "Box 1, 2, 4, or 7"],
        [40, 112, 8, "Box 3, 5, or 6"],
        [160, 110, 24, "}"],
        [200, 112, 8, "5,000"],
      ]),
    );
    expect(text.split("\n").map((line) => line.replace(/ {2,}/g, "  "))).toEqual([
      "Box 1, 2, 4, or 7  }",
      "Box 3, 5, or 6  5,000",
    ]);
  });

  /* OCR gives the height of the ink: in typewriter print a space is as wide as that. */
  it("keeps a typewritten line together that OCR read", () => {
    const word = (text: string, x0: number, x1: number, height: number) => ({
      ...{ text, x0, x1, y0: 100 - height, y1: 100 },
      ocr: true as const,
    });
    const words = [
      word("Austin,", 40, 75, 6.5),
      word("TX", 81.2, 91, 4.8),
      word("78778", 96, 121, 4.8),
      word("1,200.00", 140, 175, 4.8),
    ];
    const { text } = layOut({ number: 1, width: 612, height: 792, words });
    expect(text).toMatch(/^Austin, TX 78778 {2,}1,200\.00$/);
  });

  /* A photo is a hair askew: the amount stands higher than the town, and nearly level with its state. */
  it("keeps the words of one line together when what stands far off is higher", () => {
    const word = (text: string, x0: number, x1: number, y0: number, y1: number) => ({
      ...{ text, x0, x1, y0, y1 },
      ocr: true as const,
    });
    const words = [
      word("Boise,", 40, 65, 89.5, 97.7),
      word("ID", 69, 77.5, 90, 96.5),
      word("83706", 80.6, 105.8, 90, 96.5),
      word("24,997.78", 391.7, 436.6, 84.5, 93.4),
    ];
    const { text } = layOut({ number: 1, width: 612, height: 792, words });
    expect(text).toMatch(/^Boise, ID 83706(?:\n| {2,})/);
    /* A pen stroke read with a word makes it as high as two lines, and joins none of them. */
    const signed = [
      word("Spouse's", 55, 78, 504.7, 509.8),
      word("signature", 80, 104, 505.2, 510.2),
      word("Okonedo", 57, 102, 511.7, 523.2),
      word("Adeyemi", 106, 164, 506.9, 532.3),
    ];
    const both = layOut({ number: 1, width: 612, height: 792, words: signed }).text;
    expect(both).toMatch(/^Spouse's signature\nOkonedo {1,2}Adeyemi$/);
  });

  it("knows where each phrase and word stands in the text", () => {
    const { text, lines } = layOut(twoBoxes);
    for (const phrase of lines.flat()) {
      for (const word of phrase.words) expect(text.slice(word.start, word.end)).toBe(word.text);
      expect(text.slice(phrase.start, phrase.end)).toBe(
        phrase.words.map((word) => word.text).join(" "),
      );
    }
    expect(lines.map((line) => line.length)).toEqual([2, 2]);
  });

  it("puts words of two sizes on one line when they share a baseline", () => {
    const { text } = layOut(
      pageOf([
        [40, 100, 14, "Form W-2"],
        [140, 101, 7, "2025"],
      ]),
    );
    expect(text).toMatch(/^Form W-2 {2,}2025$/);
  });

  it("orders by place, not by the order the file draws in", () => {
    const { text } = layOut(
      pageOf([
        [40, 200, 9, "second"],
        [200, 100, 9, "right"],
        [40, 100, 9, "left"],
      ]),
    );
    expect(text.split(/\s+/)).toEqual(["left", "right", "second"]);
  });

  it("keeps the columns of a page as wide as a street, in lines of a length that can be read", () => {
    const { text } = layOut(
      pageOf([
        [40, 100, 9, "Rents"],
        [900_000, 100, 9, "Taxes"],
        [40, 112, 9, "1,310.00"],
        [900_000, 112, 9, "2,204.00"],
      ]),
    );
    const [head, row] = text.split("\n");
    expect(head.length).toBeLessThan(520);
    expect(row.indexOf("2,204.00")).toBe(head.indexOf("Taxes"));
  });

  it("is empty for a page with no words", () => {
    expect(layOut(pageOf([]))).toEqual({ text: "", lines: [] });
  });

  it.each([
    {
      name: "an SSN after its second group",
      lines: ["borrower, 666 47", "3826, in connection"],
      whole: "666 47 3826,",
    },
    {
      name: "an SSN after its first group",
      lines: ["borrower, 666", "47 3826 in connection"],
      whole: "666 47 3826",
    },
    {
      name: "an SSN at a hyphen",
      lines: ["borrower, 666-47-", "3826, in connection"],
      whole: "666-47-3826,",
    },
    {
      name: "an SSN at its first hyphen",
      lines: ["borrower, 666-", "47-3826 in connection"],
      whole: "666-47-3826",
    },
    { name: "an EIN", lines: ["the payer (12-", "3456789) reported"], whole: "(12-3456789)" },
    {
      name: "an account number with letters",
      lines: ["loan FPCU-LN-", "208-7194 was paid"],
      whole: "FPCU-LN-208-7194",
    },
    { name: "a form's name", lines: ["see Form W-", "2 for wages"], whole: "W-2" },
    { name: "a word", lines: ["this is tax-", "exempt interest"], whole: "tax-exempt" },
  ])("puts $name back together where a line of prose breaks it", ({ lines, whole }) => {
    const { text } = layOut(pageOf(lines.map((line, index) => [40, 100 + 11 * index, 9, line])));
    expect(text.split("\n")[0].endsWith(` ${whole}`)).toBe(true);
    expect(text.replace(/\s+/g, " ")).toBe(lines.join(" ").replace("- ", "-"));
  });

  it.each([
    { name: "amounts with a minus after them", lines: ["500-", "200"] },
    { name: "cents with a minus after them", lines: ["Withdrawals 1,200.50-", "300.00 deposit"] },
    { name: "whole numbers under each other", lines: ["100", "20"] },
    { name: "an amount under a label with a dash", lines: ["Interest income-", "1847"] },
    { name: "one with cents under capitals", lines: ["INTEREST INCOME-", "1,847.42"] },
    { name: "a dash that ends a line", lines: ["Copy B -", "for the employee"] },
    { name: "a number under its label", lines: ["Your SSN or ITIN", "666473826"] },
  ])("leaves $name on their lines", ({ lines }) => {
    const { text } = layOut(pageOf(lines.map((line, index) => [40, 100 + 11 * index, 9, line])));
    expect(text.split("\n")).toEqual(lines);
  });

  it("joins nothing across a gap, a column or another size of print", () => {
    const text = (...below: Print[]) =>
      layOut(pageOf([[40, 100, 9, "borrower 666-47-"], ...below])).text;
    expect(text([40, 140, 9, "3826"])).toMatch(/666-47-\n\n3826$/);
    expect(text([300, 111, 9, "3826"])).toMatch(/666-47-\n +3826$/);
    expect(text([40, 114, 14, "3826"])).toMatch(/666-47-\n3826$/);
  });
});

describe("boxesOf", () => {
  const boxes = (...lines: Parameters<typeof pageOf>[0]) =>
    boxesOf(layOut(pageOf(lines))).map(({ label, text }) => ({ label, text }));

  it("pairs a value with the label above it, not with the one beside that", () => {
    const layout = layOut(twoBoxes);
    const found = boxesOf(layout);
    expect(found).toContainEqual({
      label: "b Employer identification number (EIN)",
      text: "84-2917463",
      starts: [layout.text.indexOf("84-2917463")],
    });
    expect(found).toContainEqual(
      expect.objectContaining({ label: "1 Wages, tips, other compensation", text: "148,500.00" }),
    );
  });

  it("takes the lines under one another as one value", () => {
    expect(
      boxes(
        [40, 100, 6, "c Employer's name, address, and ZIP code"],
        [42, 112, 9, "Example Works LLC"],
        [300, 116, 9, "148,500.00"],
        [42, 124, 9, "100 Example Way"],
        [42, 136, 9, "Oakland, CA 94601"],
      ),
    ).toContainEqual({
      label: "c Employer's name, address, and ZIP code",
      text: "Example Works LLC\n100 Example Way\nOakland, CA 94601",
    });
  });

  it("pairs a value with the label to its left", () => {
    expect(boxes([40, 100, 9, "Account number"], [200, 100, 9, "EXB-100-200-01"])).toEqual([
      { label: "Account number", text: "EXB-100-200-01" },
    ]);
  });

  it("leaves a value that stands far below", () => {
    expect(boxes([40, 100, 6, "d Control number"], [40, 200, 9, "148,500.00"])).toEqual([]);
  });
});
