import { describe, expect, it } from "vitest";
import { extent, markBetween, maskIn, strokesOf } from "../../../../src/mastra/documents/strokes";
import { inkOf, placeOf } from "./printed";

/* What the ink of a number says without the engine: where it ends, its points, and its stars. */

/* A line of print of which the engine read only this part. */
const partOf = (line: string, part: string) => {
  const own = placeOf(part, line.indexOf(part));
  return strokesOf(inkOf(line), own)!;
};
const grownTo = (line: string, part: string) => {
  const box = extent(partOf(line, part), part);
  const edges = inkOf(line).filter(({ x0, x1 }) => x0 >= box.x0 - 1 && x1 <= box.x1 + 1);
  return edges.length;
};

it("knows how tall the digits are beside a dollar sign and a line of the form", () => {
  const frame = { x0: -12, x1: -6, y0: 40, y1: 130 };
  const strokes = strokesOf([frame, ...inkOf("$ 7,000")], { ...placeOf("$ 7,000"), x0: -14 })!;
  expect(strokes).toMatchObject({ size: 26, line: 100 });
});

describe("the part of a number that the engine left out", () => {
  it.each([
    ["the cents", "$425.00", "$425"],
    ["the thousands", "38,265", "265"],
    ["the first groups of an SSN", "478-93-6152", "-6152"],
    ["the last group of an SSN", "478-93-6152", "478-93"],
    ["the last digit", "1,133", "1,13"],
  ])("%s", (_, line, part) => {
    expect(grownTo(line, part)).toBe(line.length);
  });

  it.each([
    ["the next word", "2024 Form", "2024"],
    ["the next word behind a full stop", "1040.  See", "1040."],
    ["the next column", "1,133   2,200", "1,133"],
  ])("does not take in %s", (_, line, part) => {
    const strokes = partOf(line, part);
    expect(extent(strokes, part)).toBe(strokes.own);
  });
});

describe("a masked number", () => {
  it.each([
    ["***-**-1234", "***-**-"],
    ["*****1234", "*****"],
  ])("%s", (line, stars) => {
    const mask = maskIn(partOf(line, "1234"))!;
    expect(mask.text).toBe(stars);
    expect(mask.end).toBe(inkOf(line)[stars.length].x0);
  });

  it.each(["666-47-3826", "* 1234", "*** 2024     1,200.00"])("is not %s", (line) => {
    const part = line.split(" ").at(-1)!;
    expect(maskIn(partOf(line, part))).toBeUndefined();
  });
});

it("tells a point from a comma, and sees where there is neither", () => {
  const strokes = partOf("1,234.50", "1,234.50");
  const between = (left: number) => markBetween(strokes, left * 22 + 11, (left + 2) * 22 + 11);
  expect([between(0), between(4)]).toEqual([",", "."]);
  expect(markBetween(strokes, 2 * 22 + 11, 3 * 22 + 11)).toBeUndefined();
});
