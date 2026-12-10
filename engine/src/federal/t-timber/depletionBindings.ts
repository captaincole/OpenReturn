/* Part II, Timber Depletion (irs-t-timber-face-2025::sec::face-part-ii::b01, b02). */

import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { isoDate, ISODate } from "../../values.js";
import { cellOf, each, lineAt, quantityOrBlank, type Binding, type Bindings } from "./cells.js";
import type { AccountLines } from "./figures.js";
import { quantityText, unitRateText } from "./format.js";

const account = (read: (lines: AccountLines) => unknown): Binding =>
  cellOf((figures) => figures.accounts, read);

/* A money line printed only when its quantity line is stated. */
const withQuantity = (
  quantity: (lines: AccountLines) => number | undefined,
  amount: (lines: AccountLines) => number | undefined,
) => account((lines) => (quantity(lines) === undefined ? undefined : amount(lines)));

/* Line 18a, 18b: the Yes box or the No box, or unsupported when accounts disagree. */
const line18 = (read: (lines: AccountLines) => unknown): Binding =>
  account((lines) =>
    lines.section631aGap !== undefined ? unsupported(lines.section631aGap) : read(lines),
  );

const yes = (answer: (lines: AccountLines) => boolean | undefined, want: boolean) =>
  line18((lines) => (answer(lines) === want ? true : undefined));

/*
 * Line 18b is a question about an election in effect: with no election on
 * line 18a there is none to revoke, so No (QUESTIONS.md, question 5).
 */
const revokes = (lines: AccountLines): boolean => lines.elects631a && lines.revokes631a === true;

export const partIIBindings: Bindings = {
  "1.part2.1_block_and_account_name": account((lines) => lines.name),
  "1.part2.1_block_and_account_name_2": account((lines) => lineAt(lines.nameContinued, 0)),
  "1.part2.1_block_and_account_name_3": account((lines) => lineAt(lines.nameContinued, 1)),
  ...each(4, (index) => ({
    [index === 0
      ? "1.part2.1_unit_of_measure_details"
      : `1.part2.1_unit_of_measure_details_${index + 1}`]: account((lines) =>
      lineAt(lines.unitOfMeasure, index),
    ),
  })),
  "1.part2.2_estimated_timber_prior_year_col_a": account((lines) =>
    quantityText(lines.lines.line2a),
  ),
  "1.part2.2_estimated_timber_prior_year_col_b": account((lines) => lines.lines.line2b),
  "1.part2.3_quantity_correction_col_a": account((lines) =>
    quantityOrBlank(lines.inputs.correction),
  ),
  "1.part2.4a_growth_years_covered": account((lines) => lines.growthYears),
  "1.part2.4a_addition_for_growth_col_a": account((lines) =>
    quantityOrBlank(lines.inputs.growthQuantity),
  ),
  "1.part2.4b_premerchantable_transfers_col_a": account((lines) =>
    quantityOrBlank(lines.inputs.premerchantableQuantity),
  ),
  "1.part2.4b_premerchantable_transfers_col_b": account((lines) =>
    roundDollars(lines.inputs.premerchantableBasis),
  ),
  "1.part2.4c_deferred_reforestation_transfers_col_a": account((lines) =>
    quantityOrBlank(lines.inputs.deferredQuantity),
  ),
  "1.part2.4c_deferred_reforestation_transfers_col_b": account((lines) =>
    roundDollars(lines.inputs.deferredBasis),
  ),
  // Line 5: the Part I merchantable timber rows that join the account.
  "1.part2.5_timber_acquired_col_a": account((lines) =>
    quantityOrBlank(lines.inputs.acquiredQuantity),
  ),
  "1.part2.5_timber_acquired_col_b": account((lines) => roundDollars(lines.inputs.acquiredBasis)),
  "1.part2.6_addition_to_capital_col_b": account((lines) =>
    roundDollars(lines.inputs.additionToCapital),
  ),
  // Line 7: "Add lines 2 through 6."
  "1.part2.7_total_before_depletion_col_a": account((lines) => quantityText(lines.lines.line7a)),
  "1.part2.7_total_before_depletion_col_b": account((lines) => lines.lines.line7b),
  // Line 8: "Divide line 7, column (b), by line 7, column (a)."
  "1.part2.8_unit_rate_col_b": account((lines) =>
    lines.lines.line8 === undefined ? undefined : unitRateText(lines.lines.line8),
  ),
  "1.part2.9_timber_cut_col_a": account((lines) => quantityOrBlank(lines.inputs.cut)),
  // Line 10: "Multiply line 8 by line 9."
  "1.part2.10_depletion_current_year_col_b": withQuantity(
    (lines) => lines.inputs.cut,
    (lines) => lines.lines.line10,
  ),
  // Line 11: the Part III rows from the account and other disposals.
  "1.part2.11_timber_sold_col_a": account((lines) => quantityOrBlank(lines.inputs.disposed)),
  // Line 12: "Multiply line 8 by line 11."
  "1.part2.12_basis_of_sale_col_b": withQuantity(
    (lines) => lines.inputs.disposed,
    (lines) => lines.lines.line12,
  ),
  "1.part2.13_timber_lost_col_a": account((lines) => quantityOrBlank(lines.inputs.lost)),
  // Line 14: the decrease in FMV, not over the block's basis; blank while it waits for the decrease.
  "1.part2.14_basis_of_loss_col_b": withQuantity(
    (lines) => lines.inputs.lost ?? lines.inputs.fmvDecrease,
    (lines) => lines.lines.line14,
  ),
  "1.part2.15a_total_reductions_col_a": account((lines) => quantityText(lines.lines.line15a)),
  "1.part2.15b_total_reductions_col_b": account((lines) => lines.lines.line15b),
  "1.part2.16_net_quantity_and_value_col_a": account((lines) => quantityText(lines.lines.line16a)),
  "1.part2.16_net_quantity_and_value_col_b": account((lines) => lines.lines.line16b),
  "1.part2.17_cut_timber_sold_as_logs": account((lines) => quantityOrBlank(lines.cutSoldAsLogs)),
  // Line 18a (line-18a::b01): Yes for an election made now or in effect from a prior year.
  "1.part2.18a_631a_election_yes": yes((lines) => lines.elects631a, true),
  "1.part2.18a_631a_election_no": yes((lines) => lines.elects631a, false),
  // Line 18b (line-18b::b01) and its effective date on Yes.
  "1.part2.18b_631a_revoke_yes": yes(revokes, true),
  "1.part2.18b_631a_revoke_no": yes(revokes, false),
  "1.part2.18b_revocation_effective_date": line18((lines) =>
    revokes(lines) && lines.revocationEffectiveDate !== undefined
      ? ISODate.usSlash(isoDate(lines.revocationEffectiveDate))
      : undefined,
  ),
};
