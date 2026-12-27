import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { layOut } from "../../src/mastra/documents/layout";
import type { Page } from "../../src/mastra/documents/page";
import { readDocument } from "../../src/mastra/documents/read";

/*
 * Photos and scans of two forms, read with the real engine: what stands on them, numbers
 * first. The values are those of the PDFs that the pictures were made from.
 */

const FIXTURES = resolve(__dirname, "../fixtures");
const picture = (name: string) => resolve(FIXTURES, "halvorsen_ng_2024/pictures", name);

async function pageIn(name: string): Promise<Page> {
  const read = await readDocument(readFileSync(picture(name)));
  if ("refused" in read) throw new Error(`${name}: ${read.refused}`);
  return read.pages[0] as Page;
}
const linesOf = (page: Page) => layOut(page).text.replace(/ +/g, " ");

const W2 = [
  "666 47 3826",
  "84-2917463",
  "EMP-PMT-148273",
  "CO-EMP-748392-15",
  ...["148,500.", "22,847.", "9,207.", "2,153.", "12,400.", "1,485.", "6,385."],
  "MAGNUS E HALVORSEN-NG",
  "Denver, CO 80212",
];

describe("a picture of a form", () => {
  it.each([
    [
      "photo.jpg",
      "a phone's photo, held at an angle, with a shadow on it and a tag that says how to turn it",
    ],
    ["sideways-scan.jpg", "a scan that lies on its side, with nothing in the file to say so"],
  ])("reads %s, %s", async (name) => {
    const page = await pageIn(name);
    const text = linesOf(page);
    for (const value of W2) expect(text).toContain(value);
    /* A letter page, upright, with every word marked as read from a picture. */
    expect(page.height / page.width).toBeCloseTo(11 / 8.5, 1);
    expect(page.words.every(({ ocr }) => ocr)).toBe(true);
    /* What stands left of what, and above what: a box's number is still beside its label. */
    const at = (word: string) => page.words.find(({ text: own }) => own === word)!;
    expect(at("84-2917463").x0).toBeLessThan(at("9,207.").x0);
    expect(at("22,847.").y1).toBeLessThan(at("9,207.").y0);
  });

  it("reads a fax", async () => {
    const page = await pageIn("fax.png");
    const text = linesOf(page);
    for (const value of [
      "666-47-3826-A",
      "9,840.",
      "MAGNUS E HALVORSEN-NG",
      "2847 Stuart Street",
    ]) {
      expect(text).toContain(value);
    }
  });

  it("refuses a photo so blurred that a person has to guess at its digits", async () => {
    expect(await readDocument(readFileSync(picture("blurry-photo.jpg")))).toEqual({
      refused: "picture",
    });
  });

  it("reads several at once, each its own", async () => {
    const [fax, scan] = await Promise.all([pageIn("fax.png"), pageIn("sideways-scan.jpg")]);
    expect(linesOf(fax)).not.toContain("148,500.");
    expect(linesOf(scan)).toContain("148,500.");
  });
});
