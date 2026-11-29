/*
 * Which filers complete Schedule M (Form 8858), and the set of column headings
 * each uses. The filer is an individual; Form 8858's own resolver gives the
 * filer's category for each entity (federal/8858/scope.ts).
 */

import type { ForeignEntityTaxOwner, ScheduleMColumn } from "../../facts/index.js";
import type { FilerCategory } from "../8858/scope.js";

/* The three sets of column headings, one box each (irs-8858-inst-2025::sec::schedule-m-form::b02). */
export type ColumnSet =
  "controlled_foreign_partnership" | "controlled_foreign_corporation" | "us_tax_owner";

/*
 * "The first set of column headings is to be used in cases where the tax owner
 * is a CFP. The second set ... where the tax owner is a CFC. The third set ...
 * where the tax owner is a U.S. person" (schedule-m-form::b02). A category 5
 * filer (a partner of the tax owner) files no Schedule M, so its set is never
 * read.
 */
export function columnSetOf(taxOwner: ForeignEntityTaxOwner): ColumnSet {
  if (taxOwner.kind === "cfc") return "controlled_foreign_corporation";
  if (taxOwner.kind === "cfp") return "controlled_foreign_partnership";
  return "us_tax_owner";
}

/*
 * The columns a filer may fill in each set. A CFP's set is "columns (a)
 * through (e)" and a CFC's "columns (a) through (f)" (schedule-m-form::b02).
 * For a U.S. tax owner, column (b) is for the filer "only if the U.S. person
 * filing this return is other than the tax owner ... If the U.S. person
 * filing this return is the tax owner of the FDE or FB, do not enter any
 * amounts in column (b)" (schedule-m-form::b04). An individual with a U.S. tax
 * owner set is the tax owner (directly or through tiers of FDEs:
 * irs-8858-inst-2025::sec::who-must-file::b01), so the set keeps (c) to (e).
 */
export const COLUMNS_OF_SET: Readonly<Record<ColumnSet, ReadonlyArray<ScheduleMColumn>>> = {
  controlled_foreign_partnership: ["b", "c", "d", "e"],
  controlled_foreign_corporation: ["b", "c", "d", "e", "f"],
  us_tax_owner: ["c", "d", "e"],
};

/*
 * Who completes Schedule M (irs-8858-inst-2025::sec::who-must-file::b01, b03):
 * categories 1 and 2 ("Complete the entire Form 8858, including the separate
 * Schedule M"); a category 4 filer of Form 5471 ("the separate Schedule M"),
 * not a category 5 filer of Form 5471 ("Do not complete the separate Schedule
 * M"); category 1 and category 2 filers of Form 8865 (both name "the separate
 * Schedule M"). A category 5 filer completes "the first page of the Form 8858
 * and Schedule C-1" only (::b04).
 */
export function completesScheduleM(
  category: FilerCategory,
  taxOwner: ForeignEntityTaxOwner,
): boolean {
  if (category === 1 || category === 2 || category === 4) return true;
  if (category === 3) return taxOwner.kind === "cfc" && taxOwner.form5471Category === 4;
  return false;
}
