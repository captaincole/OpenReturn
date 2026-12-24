import { beforeEach, expect, it, vi } from "vitest";
import { gray } from "../../../../src/mastra/documents/gray";
import {
  pageOf,
  type PictureRead,
  readingOf as read,
} from "../../../../src/mastra/documents/picture";
import { lookOf } from "./printed";

/* What is made of the engine's words: a page, or a refusal. The engine itself is in integration/readPicture.test.ts. */

const engine = vi.hoisted(() => ({ says: [] as unknown[][], asked: 0 }));
vi.mock("../../../../src/mastra/documents/ocr", () => ({
  printIn: async () => engine.says[(engine.asked += 1) - 1] ?? [],
}));
beforeEach(() => void (engine.asked = 0));

/* A letter page at 300 dots an inch, seen in a picture of the same size as it stands. */
const [width, height] = [2550, 3300];
const AS_IT_IS = { width, height, back: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
const UPSIDE_DOWN = { width, height, back: [-1, 0, width, 0, -1, height, 0, 0, 1] };

/* A page of ten numbers, each read twice. Of some, the second look says something else. */
function readingOf(doubted: number, sure = 90, at = AS_IT_IS) {
  const looks = Array.from({ length: 10 }, (_, index) => {
    const [first, second] = [
      lookOf(`${100 + index}`, sure, 10 * index),
      lookOf(`${900 + index}`, sure, 10 * index),
    ];
    return { first, looks: [first, index < doubted ? second : first] };
  });
  return { at, words: looks.flatMap(({ first }) => first), passed: [], looks };
}
const unsureIn = (page: ReturnType<typeof pageOf>) =>
  (page as PictureRead).words.filter(({ unsure }) => unsure).length;

it("gives a page's words in points, each marked as read from a picture", () => {
  const page = pageOf(readingOf(0), 300) as PictureRead;
  expect(page).toMatchObject({ width: 612, height: 792 });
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

it("judges what the picture adds, not the words that are text of the page", () => {
  /* A clear stamp of ten numbers, and under it three words that the engine could hardly read. */
  const stamp = readingOf(0);
  const words = [...stamp.words, ...lookOf("Okonedo Adeyemi 41-88", 60, 200)];
  const known = stamp.words.map(({ x0, y0, x1, y1 }) => ({
    ...{ x0: (x0 * 72) / 300, y0: (y0 * 72) / 300, x1: (x1 * 72) / 300, y1: (y1 * 72) / 300 },
  }));
  expect(pageOf({ ...stamp, words }, 300)).toMatchObject({ words: { length: 13 } });
  expect(pageOf({ ...stamp, words }, 300, known)).toEqual({ refused: "picture" });
  /* Where the page was turned, no place says which words those are. */
  expect(pageOf({ ...stamp, words, at: UPSIDE_DOWN }, 300, known)).toMatchObject({
    words: { length: 13 },
  });
  const clear = [...stamp.words, ...lookOf("Okonedo Adeyemi 41-88", 90, 200)];
  const added = pageOf({ ...stamp, words: clear }, 300, known) as PictureRead;
  expect(added.words.map(({ text }) => text)).toEqual(["Okonedo", "Adeyemi", "41-88"]);
  /* A mark or two is no print, and a place with print that nothing was made of is not empty. */
  const marks = [...stamp.words, ...lookOf("J x", 40, 200)];
  expect(pageOf({ ...stamp, words: marks }, 300, known)).toEqual({ refused: "empty" });
  const [box] = lookOf("print", 90, 200);
  expect(pageOf({ ...stamp, passed: [box] }, 300, known)).toEqual({ refused: "picture" });
});

it.each([
  ["reads well as it is", [90], 1],
  ["stands on its head", [30, 90], 2],
  ["is a blur from both sides", [44, 28], 2],
  ["lies on its side", [2, 1, 30, 90], 4],
])("turns a page that %s until it is read", async (_, sures, times) => {
  engine.says = sures.map((sure) => lookOf("Okonedo Adeyemi", sure));
  const { words } = await read(gray(850, 1100, 255));
  expect(engine.asked).toBe(times);
  expect(words[0].sure).toBe(Math.max(...sures));
});

it.each([
  ["reads a character that stands alone in its box", 24, "D", 90, ["Okonedo", "Adeyemi", "D"]],
  ["leaves out one that is hard to read", 24, "D", 50, ["Okonedo", "Adeyemi"]],
  ["leaves out dirt that reads as a mark", 24, "]", 90, ["Okonedo", "Adeyemi"]],
  ["does not ask of a piece of a line", 6, "D", 90, ["Okonedo", "Adeyemi"]],
])("%s", async (_, wide, said, sure, expected) => {
  const page = gray(width, height, 255);
  const fill = (left: number, right: number, top: number, bottom: number) => {
    for (let row = top; row < bottom; row += 1)
      page.data.fill(0, row * width + left, row * width + right);
  };
  /* The words, so that it lies as print does, and what stands alone. */
  fill(4, 150, 76, 98);
  fill(180, 326, 76, 98);
  fill(1200, 1200 + wide, 1500, 1540);
  engine.says = [lookOf("Okonedo Adeyemi"), lookOf(said, sure)];
  const { words } = await read(page, 300);
  expect(words.map(({ text }) => text)).toEqual(expected);
});
