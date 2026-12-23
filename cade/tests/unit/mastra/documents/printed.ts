import type { Box } from "../../../../src/mastra/documents/blobs";
import type { Print } from "../../../../src/mastra/documents/ocr";

/* Print in type of one width, its digits 26 pixels high and its line at 100: the ink of each character, and what an engine may read there. */

const [WIDE, HIGH, LINE] = [22, 26, 100];
/* Each character's ink: from the left of its place, width, how far it goes above the line, and below. */
const INK: Record<string, [left: number, width: number, above: number, below: number]> = {
  ".": [8, 5, 5, 0],
  ",": [7, 7, 6, 6],
  "-": [6, 10, 12, -8],
  "*": [4, 14, 28, -14],
  $: [2, 18, 29, 3],
};

/* `at`: how many characters from the left of the line. */
export const inkOf = (text: string, at = 0): Box[] =>
  [...text].flatMap((letter, index) => {
    if (letter === " ") return [];
    const [left, width, above, below] = INK[letter] ?? [2, 18, HIGH, 0];
    const x0 = (at + index) * WIDE + left;
    return [{ x0, x1: x0 + width, y0: LINE - above, y1: LINE + below }];
  });

/* The box of a text that stands there, as a word's box is drawn. */
export const placeOf = (text: string, at = 0): Box => ({
  x0: at * WIDE,
  x1: (at + text.length) * WIDE,
  y0: LINE - HIGH - 3,
  y1: LINE + 3,
});

/* The words that a look at that place gives, all as sure as this. */
export const lookOf = (text: string, sure = 95, at = 0): Print[] =>
  [...text.matchAll(/\S+/g)].map((word) => {
    const letters = [...word[0]].map((letter, index) => {
      const x0 = (at + word.index + index) * WIDE;
      return { text: letter, sure, x0, x1: x0 + WIDE - 2 };
    });
    return { ...placeOf(word[0], at + word.index), text: word[0], sure, letters };
  });
