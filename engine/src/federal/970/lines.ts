/*
 * What Form 970 prints where. The form has no arithmetic: every line is a
 * stated answer of one LIFO election (facts/kinds/lifoElection.ts), a Yes/No
 * pair, a checkbox of a list, or a text box. This file holds the pure rules:
 * which answer a box shows, and how a text fits its boxes. No money is involved.
 */

import type { LifoPoolValueMethod, ParsedLifoElection } from "../../facts/index.js";

/* The tax year of this engine: a calendar year, the year of the return. */
export const TAX_YEAR = 2025;

/*
 * Line 1, "for the tax year ending (enter month, day, year) ▶" (face-part-i::b01):
 * the election is for the year of this return (when-to-file::b01), which ends
 * December 31. The date runs over the line's two boxes: the month in the short
 * box after the arrow, the day and year in the box on the next row.
 */
export const LINE_1_DATE = { month: "December", dayAndYear: `31, ${TAX_YEAR}` } as const;

/*
 * Characters that fit in a box at the form's 8-point font, about 4.6 points
 * each, measured from the blank PDF's widgets: line 1 goods 187 points; line 5
 * a 47-point box, then a 461-point row; line 16 a 94-point box, then a
 * 511-point row; line 21 281 points. The renderer shrinks a text that is
 * still a little too wide.
 */
export const BOX_CHARACTERS = {
  line1Goods: [40],
  line5ExcludedGoods: [10, 100],
  line16PoolValueMethod: [20, 111],
  line21RepresentativeMonth: [61],
} as const;

/* A text in its boxes ("" for a box left empty), or "statement" when it needs more room than they hold. */
export type BoxText = { kind: "boxes"; boxes: string[] } | { kind: "statement" };

/* A text's words: tabs and line breaks count as spaces, and a run of spaces is one break. */
const wordsOf = (text: string): string[] =>
  text
    .replaceAll("\t", " ")
    .replaceAll("\n", " ")
    .split(" ")
    .filter((word) => word !== "");

const withWord = (box: string, word: string): string => (box === "" ? word : `${box} ${word}`);

/*
 * "See instructions and attach a statement if necessary" (face-part-i::b01,
 * face-part-v::b01): a text that does not fit the form's boxes belongs in an
 * attached statement, which the engine does not write. A word is never cut: a
 * word that does not fit a box moves to the next box, so a long first word
 * leaves the short box after the arrow empty and starts in the row below.
 */
export function boxTextOf(text: string, widths: readonly number[]): BoxText {
  const boxes = widths.map(() => "");
  let box = 0;
  for (const word of wordsOf(text)) {
    while (box < widths.length && withWord(boxes[box], word).length > widths[box]) box += 1;
    if (box === widths.length) return { kind: "statement" };
    boxes[box] = withWord(boxes[box], word);
  }
  return { kind: "boxes", boxes };
}

/*
 * Line 16: the method's name as it prints. The form names "double-extension
 * method, link-chain method, or index method" and the Inventory Price Index
 * Computation method (face-part-iv::b02); "other" prints the taxpayer's name
 * for it.
 */
export const POOL_VALUE_METHOD_TEXT: Record<Exclude<LifoPoolValueMethod, "other">, string> = {
  double_extension: "Double-extension method",
  link_chain: "Link-chain method",
  index: "Index method",
  ipic: "Inventory price index computation (IPIC) method",
};

export function poolValueMethodText(
  method: LifoPoolValueMethod | undefined,
  description: string | undefined,
): string | undefined {
  if (method === undefined) return undefined;
  return method === "other" ? description : POOL_VALUE_METHOD_TEXT[method];
}

/* The Yes and No boxes of one question: the one that matches the answer is checked. */
export interface YesNo {
  yes: true | undefined;
  no: true | undefined;
}

export const yesNoOf = (answer: boolean | undefined): YesNo => ({
  yes: answer === true ? true : undefined,
  no: answer === false ? true : undefined,
});

/* One box of a list: checked when the answer is that box's choice, blank otherwise. */
export const choiceBox = <T extends string>(answer: T | undefined, box: T): true | undefined =>
  answer === box ? true : undefined;

/* Lines 6b and 6c are asked only on the answer above them (face-part-ii::b01). */
export function line6Answers(value: ParsedLifoElection): {
  line6b: boolean | undefined;
  line6c: boolean | undefined;
} {
  const line6b = value.priorClosingAtCost === false ? value.beginningAtCost : undefined;
  const line6c = line6b === true ? value.adjustmentOverThreeYears : undefined;
  return { line6b, line6c };
}

/*
 * Part V holds the IPIC answers of a pool valued by IPIC: "complete Parts III,
 * IV, and V, as applicable" (how-to-use-form-970::b01), and line 16 names the
 * IPIC method. Answers for Part V next to another line 16 method print nothing
 * (the fact lists the conflict as a missing answer).
 */
export function partVOf(value: ParsedLifoElection): ParsedLifoElection["ipic"] {
  return value.dollarValue?.poolValueMethod === "ipic" ? value.ipic : undefined;
}
