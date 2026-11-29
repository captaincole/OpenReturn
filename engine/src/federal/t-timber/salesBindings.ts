/* Part I (Acquisitions) and Part III (Profit or Loss From Land and Timber Sales). */

import { isoDate, ISODate } from "../../values.js";
import type { AcquisitionLines } from "./acquisitions.js";
import { basisTableBindings, PART_I_TABLE, PART_III_TABLE } from "./basisBindings.js";
import type { BasisRows } from "./basisRows.js";
import { cellOf, each, lineAt, type Binding, type Bindings } from "./cells.js";
import type { SaleLines } from "./sales.js";

const usDate = (value: string | undefined) =>
  value === undefined ? undefined : ISODate.usSlash(isoDate(value));

const acquisition = (read: (lines: AcquisitionLines) => unknown): Binding =>
  cellOf((figures) => figures.acquisitions, read);

const sale = (read: (lines: SaleLines) => unknown): Binding =>
  cellOf((figures) => figures.sales, read);

/* Part I (irs-t-timber-inst-2025::sec::how-to-report-acquisitions::b01). */
export const partIBindings: Bindings = {
  "0.part1.1_block_and_account": acquisition((lines) => lines.account),
  "0.part1.2_property_location": acquisition((lines) => lines.location),
  "0.part1.3a_seller_name_address": acquisition((lines) => lines.seller),
  "0.part1.3b_date_acquired": acquisition((lines) => usDate(lines.dateAcquired)),
  "0.part1.4a_amount_paid_cash": acquisition((lines) => lines.line4a),
  "0.part1.4b_amount_paid_interest_notes": acquisition((lines) => lines.line4b),
  "0.part1.4c_amount_paid_non_interest_notes": acquisition((lines) => lines.line4c),
  "0.part1.5a_other_consideration": acquisition((lines) => lines.line5a),
  ...each(2, (index) => ({
    [`0.part1.5b_other_consideration_explanation_${index + 1}`]: acquisition((lines) =>
      lineAt(lines.explanation, index),
    ),
  })),
  "0.part1.6_legal_expenses": acquisition((lines) => lines.line6),
  "0.part1.7_cruising_surveying_expenses": acquisition((lines) => lines.line7),
  // Line 8: "Add lines 4a through 7"; a gift or an inheritance states its basis.
  "0.part1.8_total_cost_or_basis": acquisition((lines) => lines.line8),
  // Line 9: the allocation; blank for a pay-as-cut right.
  ...basisTableBindings(PART_I_TABLE, (read) =>
    acquisition((lines) => (lines.rows === undefined ? undefined : read(lines.rows))),
  ),
};

const saleRows = (read: (rows: BasisRows) => unknown): Binding => sale((lines) => read(lines.rows));

/* Part III (irs-t-timber-inst-2025::sec::part-iii::b01, b02). */
export const partIIIBindings: Bindings = {
  "2.part3.1_block_title_of_account": sale((lines) => lines.account),
  "2.part3.2_property_location": sale((lines) => lines.location),
  "2.part3.3a_purchaser_name_address": sale((lines) => lines.purchaser),
  "2.part3.3b_date_of_sale": sale((lines) => usDate(lines.dateOfSale)),
  "2.part3.4a_amount_received_cash": sale((lines) => lines.line4a),
  "2.part3.4b_amount_received_interest_notes": sale((lines) => lines.line4b),
  "2.part3.4c_amount_received_noninterest_notes": sale((lines) => lines.line4c),
  "2.part3.5a_other_consideration": sale((lines) => lines.line5a),
  ...each(2, (index) => ({
    [`2.part3.5b_other_consideration_explanation_${index + 1}`]: sale((lines) =>
      lineAt(lines.explanation, index),
    ),
  })),
  // Line 6: "Add lines 4a, 4b, 4c, and 5a."
  "2.part3.6_total_amount_received": sale((lines) => lines.line6),
  ...basisTableBindings(PART_III_TABLE, saleRows),
  // Line 7d: the details of the timber estimate, on the six lines under "provide details".
  ...each(6, (index) => ({
    [`2.part3.7d_row${index + 7}_merchantable_timber_other_unit_details`]: sale((lines) =>
      lineAt(lines.timberEstimateDetails, index),
    ),
  })),
  "2.part3.7i_direct_sale_expenses": sale((lines) => lines.line7i),
  // Line 8: "Subtract the sum of lines 7h and 7i from line 6."
  "2.part3.8_profit_or_loss": sale((lines) => lines.line8),
};
