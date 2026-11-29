/* Part IV (Reforestation and Timber Stand Activities) and Part V (Land Ownership). */

import { cellOf, each, firstCopyOf, lineAt, onForm, type Binding, type Bindings } from "./cells.js";
import { standRowOnCopy } from "./copies.js";
import { quantityText } from "./format.js";
import type { LandLine, LandLines } from "./land.js";
import type { ReforestationLines, StandRow } from "./reforestation.js";

/* A Part IV row on the copy the binding fills: copy n holds rows 7n to 7n + 6. */
const standRow = (slot: number, read: (row: StandRow) => unknown): Binding =>
  onForm((figures, copyIndex) => {
    const row = figures.reforestation?.rows[standRowOnCopy(copyIndex, slot)];
    return row === undefined ? undefined : read(row);
  });

/* A Part IV total: every row, on the first copy. */
const total = (read: (lines: ReforestationLines) => unknown): Binding =>
  firstCopyOf((figures) =>
    figures.reforestation === undefined ? undefined : read(figures.reforestation),
  );

export const partIVBindings: Bindings = {
  ...each(7, (slot) => {
    const prefix = `3.part4.1_row${slot + 1}`;
    return {
      [`${prefix}_stand_id`]: standRow(slot, (row) => row.standId),
      [`${prefix}_activity`]: standRow(slot, (row) => row.kind),
      [`${prefix}_acres_treated`]: standRow(slot, (row) => quantityText(row.acres)),
      [`${prefix}_total_expenditures`]: standRow(slot, (row) => row.expenditures),
    };
  }),
  // Line 2: "Total" of line 1.
  "3.part4.2_total_acres_treated": total((lines) => quantityText(lines.line2Acres)),
  "3.part4.2_total_expenditures": total((lines) => lines.line2Expenditures),
  // Line 3: the reforestation rows (irs-t-timber-inst-2025::sec::line-4a::b02).
  "3.part4.3_total_reforestation_acres": total((lines) => quantityText(lines.line3Acres)),
  "3.part4.3_total_reforestation_expenses": total((lines) => lines.line3Expenses),
  // Lines 4a and 4b (line-4a::b01): wait for the filing status, which sets the limit.
  "3.part4.4a_expensed_194b": total((lines) => lines.line4a),
  "3.part4.4b_amortized_194a": total((lines) => lines.line4b),
};

const land = (read: (lines: LandLines) => unknown): Binding =>
  cellOf((figures) => figures.landAccounts, read);

/* One Part V line's three boxes: acres, total cost or other basis, average rate per acre. */
function landLineBindings(
  prefix: string,
  pick: (lines: LandLines) => LandLine | undefined,
): Bindings {
  const box = (read: (line: LandLine) => unknown) =>
    land((lines) => {
      const line = pick(lines);
      return line === undefined ? undefined : read(line);
    });
  return {
    [`${prefix}_acres`]: box((line) => quantityText(line.acres)),
    [`${prefix}_total_cost`]: box((line) => line.basis),
    [`${prefix}_avg_rate`]: box((line) => line.ratePerAcre),
  };
}

export const partVBindings: Bindings = {
  "3.part5.1_block_title_account_1": land((lines) => lines.name),
  "3.part5.1_block_title_account_2": land((lines) => lineAt(lines.nameContinued, 0)),
  "3.part5.1_block_title_account_3": land((lines) => lineAt(lines.nameContinued, 1)),
  ...landLineBindings("3.part5.2_beginning_balance", (lines) => lines.line2),
  ...landLineBindings("3.part5.3_acquisitions", (lines) => lines.line3),
  ...landLineBindings("3.part5.4_sales", (lines) => lines.line4),
  ...landLineBindings("3.part5.5_other_changes", (lines) => lines.line5),
  // Line 6: "Add lines 2 and 3, subtract line 4 and add or subtract line 5."
  ...landLineBindings("3.part5.6_ending_balance", (lines) => lines.line6),
  ...each(7, (index) => ({
    [`3.part5.additional_information_${index + 1}`]: firstCopyOf((figures) =>
      lineAt(figures.additionalInformation, index),
    ),
  })),
};
