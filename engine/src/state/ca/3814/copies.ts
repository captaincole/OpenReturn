/*
 * More donations than Part I prints: "When completing the table, if
 * additional space is necessary, use additional forms FTB 3814 to report all
 * qualified products being donated and their respective information"
 * (ca-3814-inst-2025::sec::specific-line-instructions::b01). Copy n prints the
 * donations 21n to 21n + 20 in rows a to u, and its Part I line 2 adds those
 * rows. Part II, which takes every donation, prints on the first copy only;
 * the header prints on each copy (as Form 4255, federal/4255/copies.ts).
 */

import { PRINTED_ROWS } from "./lines.js";

/* The copies the form needs for `donations` rows: one for each 21, at least one. */
export function form3814CopyCount(donations: number): number {
  let copies = 1;
  while (copies * PRINTED_ROWS < donations) copies += 1;
  return copies;
}

/* The donations one copy prints in rows a to u. */
export const donationsOnCopy = <Row>(rows: readonly Row[], copyIndex: number): readonly Row[] =>
  rows.slice(copyIndex * PRINTED_ROWS, (copyIndex + 1) * PRINTED_ROWS);
