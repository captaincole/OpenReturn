/*
 * The Part II lines of Schedule CA (540NR): the lines that hold a total in
 * every column, and the lines each total adds. Column D and column E
 * (columns.ts, figuredColumnE.ts) both read this list.
 */

import type { CaStatedAmountLine } from "../../../facts/index.js";

export const TOTALS = {
  "1z": ["1a", "1b", "1c", "1d", "1e", "1f", "1g", "1h", "1i"],
  b9a: [
    "b8b",
    "b8c",
    "b8e",
    "b8g",
    "b8h",
    "b8i",
    "b8j",
    "b8k",
    "b8l",
    "b8m",
    "b8p",
    "b8q",
    "b8r",
    "b8s",
    "b8t",
    "b8u",
    "b8v",
    "b8z",
  ],
  b10: [
    "1z",
    "2b",
    "3b",
    "4b",
    "5b",
    "7a",
    "b2a",
    "b3",
    "b4",
    "b5",
    "b6",
    "b9a",
    "b9b1",
    "b9b2",
    "b9b3",
  ],
  c25: ["c24a", "c24b", "c24d", "c24e", "c24f", "c24g", "c24h", "c24k", "c24z"],
  c26: ["c12", "c14", "c15", "c16", "c17", "c18", "c19a", "c20", "c21", "c23", "c25"],
} as const;

export type TotalLine = keyof typeof TOTALS | "c27";
export type PartIILine = CaStatedAmountLine | TotalLine;
