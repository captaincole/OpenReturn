import { expect, it } from "vitest";
import { judged } from "../../../../src/mastra/documents/looks";
import { strokesOf } from "../../../../src/mastra/documents/strokes";
import { inkOf, lookOf, placeOf } from "./printed";

/* A number that was read two or four times: what it says, and whether it is unsure ("?"). */

type Look = [text: string, sure: number];
function said(looks: Look[], ink?: string): string {
  const all = looks.map(([text, sure]) => lookOf(text, sure));
  const strokes = ink ? strokesOf(inkOf(ink), placeOf(ink)) : undefined;
  const words = judged({ first: all[0], looks: all, strokes });
  return words.map(({ text, unsure }) => text + (unsure ? "?" : "")).join(" ");
}

it.each<[string, Look[], string]>([
  [
    "two looks agree",
    [
      ["666-47-3826", 90],
      ["666-47-3826", 80],
    ],
    "666-47-3826",
  ],
  [
    "three of four agree, and the other is unsure of itself",
    [
      ["$41.39", 84],
      ["$41.38", 60],
      ["$41.39", 95],
      ["$41.39", 75],
    ],
    "$41.39",
  ],
  [
    "three of four agree, and the other is sure",
    [
      ["$20.04", 92],
      ["$20.94", 85],
      ["$20.04", 91],
      ["$20.04", 79],
    ],
    "$20.04?",
  ],
  [
    "two of four agree",
    [
      ["528-63-4917", 90],
      ["528-63-4977", 70],
      ["528-63-4917", 90],
      ["523-63-4917", 60],
    ],
    "528-63-4917?",
  ],
  [
    "the page's own look was the wrong one",
    [
      ["478-933-6152", 0],
      ["478-93-6152", 90],
      ["478-93-6152", 91],
      ["478-93-6152", 88],
    ],
    "478-93-6152",
  ],
  [
    "a look that guesses does not count",
    [
      ["53711", 95],
      ["SCF 1/7", 7],
      ["53711", 96],
      ["53711", 96],
    ],
    "53711",
  ],
  [
    "a line beside the number was read as a 1",
    [
      ["1211370838", 87],
      ["1211370838", 80],
      ["211370838", 0],
      ["1211370838", 84],
    ],
    "1211370838?",
  ],
  [
    "they agree and all guess",
    [
      ["5028173946", 40],
      ["5028173946", 45],
    ],
    "5028173946?",
  ],
  [
    "the digits agree and a letter does not",
    [
      ["PCC-STU-B284", 90],
      ["PCC-STU-D284", 90],
    ],
    "PCC-STU-B284?",
  ],
  [
    "none has a digit it is sure of",
    [
      ["8a 7350545", 0],
      ["fiN2", 10],
    ],
    "8a? 7350545?",
  ],
  [
    "one saw the point as a space",
    [
      ["$1,671 00", 96],
      ["$1,671.00", 90],
    ],
    "$1,671.00",
  ],
])("%s", (_, looks, expected) => {
  expect(said(looks)).toBe(expected);
});

it("puts in a point that only the ink shows, and asks", () => {
  /* The letters of a look stand where their ink does, so "134" has a space's width in it. */
  const [left, right] = lookOf("$1 34", 95);
  const look = [
    { ...left, x1: right.x1, text: "$134", letters: [...left.letters, ...right.letters] },
  ];
  const strokes = strokesOf(inkOf("$1.34"), placeOf("$1.34"));
  expect(judged({ first: look, looks: [look, look], strokes })).toMatchObject([
    { text: "$1.34", unsure: true },
  ]);
});

it("reads a masked number by its ink and its last four digits", () => {
  const line = "***-**-9518";
  const first = lookOf("*kk_kk_Q518", 30);
  const strokes = strokesOf(inkOf(line), placeOf(line));
  const masked = (shown: string, sure: number) =>
    judged({ first, looks: [first, first], strokes, shown: lookOf(shown, sure, 7) }).map(
      ({ text, unsure }) => [text, !!unsure],
    );
  expect(masked("9518", 95)).toEqual([["***-**-9518", false]]);
  expect(masked("-9518", 95)).toEqual([["***-**-9518", false]]);
  expect(masked("Q518", 95)).toEqual([["***-**-Q518", true]]);
  expect(masked("9518", 30)).toEqual([["***-**-9518", true]]);
});

it("asks when the ink of an end 1 is a line of the form, though every look took it for a 1", () => {
  const look = lookOf("1211370838", 95);
  const unsure = (edge: Partial<ReturnType<typeof placeOf>>) => {
    const [first, ...rest] = inkOf("1211370838");
    const strokes = strokesOf([{ ...first, ...edge }, ...rest], placeOf("1211370838"));
    return !!judged({ first: look, looks: [look, look], strokes })[0].unsure;
  };
  expect(unsure({})).toBe(false);
  expect(unsure({ x1: 6 })).toBe(true);
  expect(unsure({ y0: 65, y1: 105 })).toBe(true);
  /* The side of the next cell, one piece with all of it, and a dark bar that the number stands on. */
  expect(unsure({ y0: 65, y1: 105, x1: 600 })).toBe(true);
  expect(unsure({ y0: 65, y1: 105, x0: -200, x1: 600 })).toBe(false);
});
