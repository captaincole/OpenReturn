import { describe, expect, it } from "vitest";
import { type Gray, gray, moved, redrawn } from "../../../../src/mastra/documents/gray";
import { sheetIn } from "../../../../src/mastra/documents/sheet";
import { DOTS, type Upright, waysUp } from "../../../../src/mastra/documents/straight";

/* Where a page is in a picture and how it lies, on a page drawn by hand: a sheet of paper with lines of strokes. */

const [WIDTH, HEIGHT] = [850, 1100];
function pageOfPrint(): Gray {
  const page = gray(WIDTH, HEIGHT, 230);
  /* Letters and spaces of any width: were they all alike, they would stand in columns. */
  let seed = 1;
  const upTo = (most: number) => (seed = (seed * 1103515245 + 12345) % 2 ** 31) % most;
  for (let top = 100; top < 1000; top += 30) {
    for (let left = 100, wide = 0; left < 700; left += wide + 3 + upTo(12)) {
      wide = 3 + upTo(10);
      for (let row = top; row < top + 14; row += 1)
        page.data.fill(40, row * WIDTH + left, row * WIDTH + left + wide);
    }
  }
  return page;
}

type Corner = [across: number, down: number];
/* The page as a camera sees it on a dark table, with its corners there. */
function onTable(corners: [Corner, Corner, Corner, Corner], width = 1200, height = 1500): Gray {
  const [topLeft, topRight, , bottomLeft] = corners;
  /* A page turned and scaled, not seen at an angle: three corners say it all. */
  const [wide, lean, left] = [
    (topRight[0] - topLeft[0]) / WIDTH,
    (bottomLeft[0] - topLeft[0]) / HEIGHT,
    topLeft[0],
  ];
  const [rise, high, top] = [
    (topRight[1] - topLeft[1]) / WIDTH,
    (bottomLeft[1] - topLeft[1]) / HEIGHT,
    topLeft[1],
  ];
  /* From the table to the page. */
  const size = wide * high - lean * rise;
  const across = [high, -lean, lean * top - high * left];
  const down = [-rise, wide, rise * left - wide * top];
  const back = [...across, ...down, 0, 0, size];
  const page = pageOfPrint();
  const seen = redrawn(page, width, height, back);
  seen.data.forEach((_, at) => {
    const [across, down] = moved(back, at % width, Math.floor(at / width));
    if (across < 0 || down < 0 || across >= WIDTH - 1 || down >= HEIGHT - 1) seen.data[at] = 70;
  });
  return seen;
}

const turned = (angle: number, scale = 1): [Corner, Corner, Corner, Corner] => {
  const [cosine, sine] = [Math.cos(angle) * scale, Math.sin(angle) * scale];
  const at = (across: number, down: number): Corner => [
    600 + cosine * (across - WIDTH / 2) - sine * (down - HEIGHT / 2),
    750 + sine * (across - WIDTH / 2) + cosine * (down - HEIGHT / 2),
  ];
  return [at(0, 0), at(WIDTH, 0), at(WIDTH, HEIGHT), at(0, HEIGHT)];
};

/* Where the page's top left corner and the end of its heading are, by what was found. */
const seenAt = ({ back, width, height }: Upright, across: number, down: number) =>
  moved(back, (across / WIDTH) * width, (down / HEIGHT) * height);

function expectNear([left, top]: [number, number], [across, down]: Corner, off = 12) {
  expect(Math.hypot(left - across, top - down)).toBeLessThan(off);
}

describe("a page on a table", () => {
  it("is found by its corners", () => {
    const corners = turned(0.05, 0.9);
    const found = sheetIn(onTable(corners))!;
    corners.forEach((corner, at) => expectNear([...found[at]], corner));
  });

  it("is found whole when it was folded and one part is in the shade", () => {
    const corners = turned(0.05, 0.9);
    const picture = onTable(corners);
    picture.data.forEach((value, at) => {
      if (value > 70 && at > 600 * picture.width) picture.data[at] = 0.8 * value;
    });
    const found = sheetIn(picture)!;
    corners.forEach((corner, at) => expectNear([...found[at]], corner, 20));
  });

  it.each([-0.12, 0, 0.12])("is straightened when it lies %f turned", (angle) => {
    const corners = turned(angle, 0.9);
    const [first] = waysUp(onTable(corners));
    expectNear(seenAt(first, 0, 0), corners[0]);
    expectNear(seenAt(first, WIDTH, HEIGHT), corners[2]);
  });

  it("is looked at from both sides when its lines run down the picture", () => {
    const corners = turned(Math.PI / 2, 0.9);
    const ways = waysUp(onTable(corners)).slice(0, 2);
    const tops = ways.map((way) => seenAt(way, 0, 0));
    expect(
      tops.some((top) => Math.hypot(top[0] - corners[0][0], top[1] - corners[0][1]) < 12),
    ).toBe(true);
    for (const { width, height } of ways) expect(height).toBeGreaterThan(width);
  });
});

it("takes a scan as it is, with no table around it", () => {
  const [first, second, ...others] = waysUp(pageOfPrint());
  expectNear(seenAt(first, 0, 0), [0, 0], 3);
  expectNear(seenAt(second, 0, 0), [WIDTH, HEIGHT], 3);
  /* The other two are for a page whose lines were taken for rows of print. */
  expectNear(seenAt(others[0], 0, 0), [0, HEIGHT], 3);
  expectNear(seenAt(others[1], 0, 0), [WIDTH, 0], 3);
  expect([first.width, first.height]).toEqual([8.5 * DOTS, 11 * DOTS]);
});

it("keeps a part of a page at the size it has there, as it stands", () => {
  const part = { ...gray(400, 100, 255) };
  expect(waysUp(part, 2 * DOTS)).toMatchObject([{ width: 200, height: 50 }]);
  expect(waysUp(part)[0].width).toBeGreaterThan(2000);
});

it("takes a page that claims to be four feet high for a letter page", () => {
  /* At 25 dots an inch it would be 10,200 by 13,200 pixels: more memory than there may be. */
  const [{ width, height }] = waysUp(pageOfPrint(), 25);
  expect([width, height]).toEqual([8.5 * DOTS, 11 * DOTS]);
});
