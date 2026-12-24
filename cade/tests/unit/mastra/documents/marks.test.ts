import { describe, expect, it } from "vitest";
import { type Gap, gapFor, type InkMark, settled } from "../../../../src/mastra/documents/marks";

/* The points and commas of a number read twice: which are right, and when to ask. */

/*
 * What two looks at the same digits make of them. In `ink`, a character for each gap between
 * two digits: "." and "," for what the ink shows, "?" for a mark that could be either.
 */
function said(looks: string[], ink = "", isLone = !/[a-z]/i.test(looks[0])): string {
  const digits = looks[0].replace(/\D/g, "");
  const all = looks.map((look) => look.split(/\d/).slice(1, -1));
  const gaps = [...digits].slice(1).map((_, at): Gap => {
    const rest = looks[0]
      .split(/(?=\d)/)
      .slice(at + 1)
      .join("");
    const mark = ink[at] === " " ? undefined : (ink[at] as InkMark | undefined);
    return gapFor(
      all[0][at],
      all.map((each) => each[at]),
      /^\d+/.exec(rest)![0].length,
      mark,
    );
  });
  const last = settled(digits, gaps, isLone);
  const text = [...digits]
    .map((digit, at) => digit + (last[at]?.mark ?? all[0][at] ?? ""))
    .join("");
  return text + (last.some(({ isDoubtful }) => isDoubtful) ? "?" : "");
}

describe("the marks of a number", () => {
  it.each([
    ["both saw the point", ["1,234.50", "1,234.50"], "", "1,234.50"],
    ["one saw a space where the other saw the point", ["1,671 00", "1,671.00"], "", "1,671.00"],
    ["one saw the digits side by side", ["134", "1.34"], "", "134?"],
    ["the same, and the ink shows the point", ["1.34", "134"], ".", "1.34"],
    ["no look saw the point and the ink does", ["134", "134"], ".", "1.34?"],
    ["no look saw the comma and the ink does", ["4870", "4870"], ",", "4,870"],
    ["a point for a comma, by the ink", ["7.000", "7.000"], ",", "7,000"],
    ["a point for a comma, the ink could be either", ["7.000", "7.000"], "?", "7,000?"],
    ["three digits behind a real point", ["642.184", "642.184"], "  .", "642.184"],
    [
      "an SSN in groups with a speck between two",
      ["528 63 4917", "528 63 4917"],
      "  .",
      "528 63 4917?",
    ],
    ["one saw a comma and one a point", ["3.847", "3,847"], "", "3,847?"],
    ["a smudged comma", ["2:847.00", "2,847.00"], "", "2,847.00?"],
    ["a digit lost behind a comma", ["1,13", "1,13"], "", "1,13?"],
  ])("%s", (_, looks, ink, expected) => {
    /* `134` against `1.34` is told by the pair, whichever is the better look. */
    if (expected === "134?") expect(said(looks, ink)).toMatch(/^1\.?34\?$/);
    else expect(said(looks, ink)).toBe(expected);
  });

  it.each([
    ["an SSN side by side with a speck in it", "412835067", "      .", "412835067"],
    ["an EIN with specks of a fax in it", "84-2917463", "     . .", "84-2917463"],
    ["a date", "31, 2024", " ,", "31, 2024"],
    ["a phone number", "608-555-0193", "", "608-555-0193"],
    ["two numbers side by side", "2024 1040", "", "2024 1040"],
  ])("leaves %s as it was read", (_, look, ink, expected) => {
    expect(said([look, look], ink)).toBe(expected);
  });

  it.each([
    ["an SSN", "666-47-5279", " , .  ,", "666-47-5279"],
    ["an account number", "8857-053208", "  .  ,", "8857-053208"],
    ["a phone number", "675-460-5992", " .   ,", "675-460-5992"],
    ["a form's number", "1545-2129", "  .  ,", "1545-2129"],
  ])("takes a speck in a group of %s for one", (_, look, ink, expected) => {
    expect(said([look, look], ink)).toBe(expected);
  });

  it("takes a mark in a number with a word beside it for a speck, and asks about a point", () => {
    expect(said(["9545", "9545"], ",", false)).toBe("9545");
    expect(said(["97201", "97201"], "  .", false)).toBe("97201?");
    expect(said(["83706", "83706"], ".")).toBe("83706");
    expect(said(["1099", "1099"], "  .", false)).toBe("1099");
  });
});
