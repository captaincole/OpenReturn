/*
 * More items than one Form T holds. Each part asks for one item at a time and
 * more on "additional pages" or "additional sheets ... following the format"
 * (irs-t-timber-inst-2025::sec::how-to-report-acquisitions::b01,
 * lines-1-through-6::b01, part-iii::b02, part-v::b01). The engine prints a
 * whole Form T for each: copy n holds acquisition n, timber account n, sale n,
 * land account n and Part IV rows 7n to 7n + 6. Part IV lines 2 to 4b add
 * every row and print on the first copy only, as Form 4797 prints its totals
 * (4797/copies.ts). So do the Additional Information lines.
 */

import type { FormTFigures } from "./figures.js";
import { STAND_ROWS_PER_COPY } from "./reforestation.js";

/* The copies the form needs: enough for the part with the most items, at least one. */
export function formTCopyCount(figures: FormTFigures | undefined): number {
  if (figures === undefined) return 1;
  const standRows = figures.reforestation?.rows.length ?? 0;
  let standCopies = 0;
  while (standCopies * STAND_ROWS_PER_COPY < standRows) standCopies += 1;
  return Math.max(
    1,
    figures.acquisitions.length,
    figures.accounts.length,
    figures.sales.length,
    figures.landAccounts.length,
    standCopies,
  );
}

/* The Part IV row a copy prints in its place `slot` (0 to 6). */
export const standRowOnCopy = (copyIndex: number, slot: number): number =>
  copyIndex * STAND_ROWS_PER_COPY + slot;
