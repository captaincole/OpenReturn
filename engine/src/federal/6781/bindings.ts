/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form6781FilingInfo } from "./filingInfo.js";
import { rowBindings } from "./rowBindings.js";
import type { Form6781 } from "./types.js";

/*
 * MANUAL EDIT: every line comes from the plan (plan.ts), which the resolver
 * builds while the form files. Boxes A to C are the stated elections
 * (irs-6781-form-2025::sec::box-a-mixed-straddle-election::b01,
 * box-b-straddle-by-straddle::b01, box-c-mixed-straddle-account::b01); box D is
 * checked with a loss to carry back on line 6 (box-c-mixed-straddle-account::b03),
 * and then lines 6 to 9 are gaps (QUESTIONS.md, question 1).
 * Lines 2 to 9: face-part-i::b01; lines 11a to 13b: face-part-ii::b01, b02.
 */
export function register(): void {
  defineForm<Form6781, Form6781FilingInfo>("form-6781", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.header.box_a_mixed_straddle_election": (_, info) => info.form6781?.boxA,
      "0.header.box_b_straddle_by_straddle_identification_election": (_, info) =>
        info.form6781?.boxB,
      "0.header.box_c_mixed_straddle_account_election": (_, info) => info.form6781?.boxC,
      "0.header.box_d_net_section_1256_loss_election": (_, info) => info.form6781?.boxD,
      ...rowBindings(),
      "0.line.2_total_col_b": (_, info) => info.form6781?.partIBase?.line2Loss,
      "0.line.2_total_col_c": (_, info) => info.form6781?.partIBase?.line2Gain,
      "0.line.3_net_gain_or_loss": (_, info) => info.form6781?.partIBase?.line3,
      // MANUAL EDIT: line-4::b01, b02: the statement's items plus Part II's part; blank with neither.
      "0.line.4_form_1099b_adjustments": (_, info) => info.form6781?.line4,
      "0.line.5_combine_lines_3_and_4": (_, info) => info.form6781?.line5,
      // MANUAL EDIT: skipped on a net gain (the Note); -0- when box D is not checked.
      "0.line.6_loss_carried_back": (_, info) => info.form6781?.line6,
      "0.line.7_combine_lines_5_and_6": (_, info) => info.form6781?.line7,
      // MANUAL EDIT: 40% and 60% of line 7, nearest dollar.
      "0.line.8_short_term_capital_gain_loss": (_, info) => info.form6781?.line8,
      "0.line.9_long_term_capital_gain_loss": (_, info) => info.form6781?.line9,
      // MANUAL EDIT: losses print as positive amounts inside the form's parentheses.
      "0.line.11a_short_term_straddle_losses": (_, info) => info.form6781?.line11a,
      "0.line.11b_long_term_straddle_losses": (_, info) => info.form6781?.line11b,
      "0.line.13a_short_term_straddle_gains": (_, info) => info.form6781?.line13a,
      "0.line.13b_long_term_straddle_gains": (_, info) => info.form6781?.line13b,
    },

    // The identifying-number widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
