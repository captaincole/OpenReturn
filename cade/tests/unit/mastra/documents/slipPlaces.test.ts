import { describe, expect, it } from "vitest";
import { layOut } from "../../../../src/mastra/documents/layout";
import { placesMended } from "../../../../src/mastra/documents/slipPlaces";
import { findAllIds } from "../../../../src/mastra/redact/find";
import { pageOf, type Print } from "./pages";

/*
 * Addresses that OCR misread. Each is still hidden, and what was mended is marked
 * unsure ("?"), so that Cade asks. Every address is made up.
 */

const scanned = (...lines: string[]) => {
  const prints = lines.map((text, row): Print => [40, 60 + 12 * row, 10, text]);
  const page = pageOf(prints);
  return { ...page, words: page.words.map((word) => ({ ...word, ocr: true as const })) };
};
/* The lines after mending, a "?" after each unsure word, and braces around what is hidden. */
function shown(...lines: string[]): string[] {
  const { text, lines: rows } = layOut(placesMended(scanned(...lines)));
  const marks = [
    ...findAllIds(text, []).flatMap(({ start, end }) => [
      { at: start, mark: "{" },
      { at: end, mark: "}" },
    ]),
    ...rows
      .flat()
      .flatMap((phrase) => phrase.words)
      .filter((word) => word.unsure)
      .map((word) => ({ at: word.end, mark: "?" })),
  ].sort((left, right) => right.at - left.at);
  let out = text;
  for (const { at, mark } of marks) out = out.slice(0, at) + mark + out.slice(at);
  return out.split("\n").map((line) => line.trim().replace(/ {2,}/g, "  "));
}

describe("an address that OCR misread", () => {
  it.each([
    [["2847 Stuart 5treet"], ["{2847 Stuart Street?}"]],
    [["2716 Wintergreen PI"], ["{2716 Wintergreen Pl}"]],
    [["|-2847 Stuart Street"], ["{2847 Stuart Street}"]],
    [
      ["2847 Stuart Street", "Denver, C0 8O212"],
      ["{2847 Stuart Street}", "{Denver}, CO? {80212?}"],
    ],
    [
      ["Z847 Stuart Street", "Denver, CQ 80212"],
      ["{2847? Stuart Street}", "{Denver}, CO? {80212}"],
    ],
    /* Not to be mended, and hidden all the same. */
    [["Denver, CO f0212"], ["{Denver}, CO {f0212?}"]],
    [["Denver, CO 8021"], ["{Denver}, CO {8021?}"]],
    /* The ZIP code of another state: one of the two is wrong. */
    [["Denver, CO 30212"], ["{Denver}, CO {30212?}"]],
    [["Austin, 12,8 78745"], ["{Austin}, TX? {78745}"]],
    [["Portland, O 97201"], ["{Portland}, OR? {97201}"]],
    [["0akland, CA 94607"], ["{Oakland},? CA {94607}"]],
    [
      ["P.0. 8ox 982901", "Reno, NV 89501"],
      ["{P.O.? Box? 982901}", "{Reno}, NV {89501}"],
    ],
    /* A mark by the state or the ZIP code, or in it. */
    ...[
      "AK| 99508",
      "AK |99508",
      "AK \u201899508",
      "AK, 99508",
      "AK. 99508",
      "ak 99508",
      "A K 99508",
    ].map((end) => [[`Anchorage, ${end}`], ["{Anchorage}, AK {99508}"]]),
    [["Anchorage, AK 9.9508"], ["{Anchorage}, AK {99508}"]],
    [["Anchorage AK 995.08"], ["{Anchorage} AK {99508}"]],
    [["Anchorage, AX 99508"], ["{Anchorage}, AK? {99508}"]],
    [["Denver, CD 80212"], ["{Denver}, CO? {80212}"]],
    [["Portland, ui! 97201"], ["{Portland}, OR? {97201}"]],
    [
      ["P.O. Box 30039", "Reno, NV 89520"],
      ["{P.O. Box 30039}", "{Reno}, NV {89520}"],
    ],
    [["overland Park, KS 66210"], ["{Overland Park}, KS {66210}"]],
    [["9.545 Quail Hollow Rd"], ["{9545 Quail Hollow Rd}"]],
  ])("%j", (lines, expected) => expect(shown(...lines)).toEqual(expected));

  it("does not question a letter that can only be another", () => {
    expect(shown("1400 Post Oak BIvd", "Burlington, vT 05401")).toEqual([
      "{1400 Post Oak Blvd}",
      "{Burlington}, VT {05401}",
    ]);
  });
});

it("changes nothing else", () => {
  for (const line of [
    "Cat. No. 11320B  Form 1099-INT",
    "15 State  CA  12345678  148,500.00",
    "State income tax  CO  80,212  1,2O5",
    "Denver  CO  80,212",
    "Paid in 46,500",
    "1,250 Main Street Capital Corp",
    "12a Code 5treet",
    "Securities, Inc. 2025",
    /* A word before five digits is no state that was misread. */
    "P.O. Box 90210",
    "P.O. BOX 43001",
    "Dept. No 60601",
    "Check no 10500",
    "Rent, May 12500",
    "St. Jude 12500",
    "Depreciation, SL 27500",
    "Schwab, 2024 75001",
    "Okonedo, W-2 57318",
    "6a is 51\u2013100",
  ]) {
    const page = scanned(line);
    expect(placesMended(page).words.map(({ text }) => text)).toEqual(
      page.words.map(({ text }) => text),
    );
  }
});

it("leaves a page that no OCR read as it is", () => {
  const page = pageOf([[40, 60, 10, "2847 Stuart 5treet, Denver, C0 8O212"]]);
  expect(placesMended(page).words.map(({ text, unsure }) => ({ text, unsure }))).toEqual(
    page.words.map(({ text }) => ({ text, unsure: undefined })),
  );
});
