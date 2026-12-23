import { expect, it } from "vitest";
import { pageOf, type PictureRead } from "../../../../src/mastra/documents/picture";
import { lookOf } from "./printed";

/* What is made of the engine's words: a page, or a refusal. The engine itself is in integration/readPicture.test.ts. */

/* A letter page at 300 dots an inch, seen in a picture of the same size as it stands. */
const [width, height] = [2550, 3300];
const AS_IT_IS = { width, height, back: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
const UPSIDE_DOWN = { width, height, back: [-1, 0, width, 0, -1, height, 0, 0, 1] };

/* A page of ten numbers, each read twice. Of some, the second look says something else. */
function readingOf(doubted: number, sure = 90, at = AS_IT_IS) {
  const looks = Array.from({ length: 10 }, (_, index) => {
    const [first, second] = [
      lookOf(`${100 + index}`, 90, 10 * index),
      lookOf(`${900 + index}`, 90, 10 * index),
    ];
    return { first, looks: [first, index < doubted ? second : first] };
  });
  return { at, sure, words: looks.flatMap(({ first }) => first), looks };
}
const unsureIn = (page: ReturnType<typeof pageOf>) =>
  (page as PictureRead).words.filter(({ unsure }) => unsure).length;

it("gives a page's words in points, each marked as read from a picture", () => {
  const page = pageOf(readingOf(0), 300) as PictureRead;
  expect(page).toMatchObject({ width: 612, height: 792, isMoved: false });
  expect(page.words).toHaveLength(10);
  /* The second number is ten characters from the left, 22 pixels each. */
  expect(page.words[1]).toMatchObject({ text: "101", ocr: true });
  expect(page.words[1].x0).toBeCloseTo((220 * 72) / 300);
  expect(page.words[1]).not.toHaveProperty("unsure");
});

it("refuses a page that is hard to read as a whole", () => {
  expect(pageOf(readingOf(0, 74))).toEqual({ refused: "picture" });
  expect(pageOf(readingOf(0, 75))).not.toHaveProperty("refused");
});

it("marks the numbers that it doubts, and refuses the page when they are too many", () => {
  expect(unsureIn(pageOf(readingOf(4)))).toBe(4);
  expect(pageOf(readingOf(5))).toEqual({ refused: "picture" });
});

it("says when the page was turned to be read", () => {
  expect(pageOf(readingOf(0, 90, UPSIDE_DOWN), 300)).toMatchObject({ isMoved: true });
});
