/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { SSN } from "../../values.js";
import type { Form4952FilingInfo } from "./filingInfo.js";
import { line4a, line4b, line5 } from "./incomeLines.js";
import {
  netCapitalGainFromDispositions,
  netGainFromDispositions,
  notHeldForInvestment,
} from "./lines.js";
import type { Form4952 } from "./types.js";

export function register(): void {
  defineForm<Form4952, Form4952FilingInfo>("form-4952", {
    bindings: {
      // No combined-name fact; concatenate first + last. The MFJ spouse name is not modeled.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.line.1_investment_interest_paid": (_, info) => roundDollars(info.investmentInterestPaid),
      "0.line.2_disallowed_prior_year_interest": (_, info) =>
        roundDollars(info.disallowedInterestCarryover),
      // A subtotal stays blank, not "0", when every addend is blank.
      "0.line.3_total_investment_interest": (form) => {
        const line1 = form["0.line.1_investment_interest_paid"];
        const line2 = form["0.line.2_disallowed_prior_year_interest"];
        if (line1 === undefined && line2 === undefined) return undefined;
        return sum(line1, line2);
      },
      /*
       * MANUAL EDIT: Part II. Line 4a is gross income from property held for
       * investment (incomeLines.ts): Form 1040 line 2b (interest after the Form
       * 8815 exclusion, a K-1's, a tax credit bond's), line 3b (ordinary
       * dividends, a K-1's, a PFIC's, a child's on Form 8814 line 9), each Form
       * 8814 line 12 less its Alaska Permanent Fund dividend share, portfolio
       * royalties and a trust's other portfolio income. Net gain from
       * dispositions goes on 4d.
       */
      "0.line.4a_gross_investment_income": line4a,
      "0.line.4b_qualified_dividends": line4b,
      "0.line.4c_income_less_qualified_dividends": (form) => {
        const line4a = form["0.line.4a_gross_investment_income"];
        if (line4a === undefined) return undefined;
        return line4a - (form["0.line.4b_qualified_dividends"] ?? 0);
      },
      /*
       * MANUAL EDIT: "the excess, if any" of gains over losses: a net loss is 0.
       * Only property held for investment (lines.ts notHeldForInvestment).
       */
      "0.line.4d_net_gain_investment_property": (form, info) => {
        const excluded = notHeldForInvestment(info);
        if (excluded === undefined || "unsupported" in excluded) return excluded;
        const net = netGainFromDispositions(form, excluded);
        return net === undefined ? undefined : atLeast(0, net);
      },
      "0.line.4e_smaller_net_gain_or_capital_gain": (form, info) => {
        const line4d = form["0.line.4d_net_gain_investment_property"];
        const excluded = notHeldForInvestment(info);
        if (line4d === undefined || excluded === undefined || "unsupported" in excluded) {
          return undefined;
        }
        return Math.min(line4d, netCapitalGainFromDispositions(form, excluded));
      },
      "0.line.4f_net_gain_less_capital_gain": (form) => {
        const line4d = form["0.line.4d_net_gain_investment_property"];
        const line4e = form["0.line.4e_smaller_net_gain_or_capital_gain"];
        if (line4d === undefined || line4e === undefined) return undefined;
        return line4d - line4e;
      },
      // MANUAL EDIT: the election is capped: "don't enter more than the sum of lines 4b and 4e".
      "0.line.4g_elected_investment_income": (form, info) => {
        const elected = info.electedQualifiedDividendsAndGain;
        if (elected === undefined) return undefined;
        const cap = sum(
          form["0.line.4b_qualified_dividends"],
          form["0.line.4e_smaller_net_gain_or_capital_gain"],
        );
        return Math.min(roundDollars(elected), cap);
      },
      "0.line.4h_investment_income": (form) => {
        const line4c = form["0.line.4c_income_less_qualified_dividends"];
        const line4f = form["0.line.4f_net_gain_less_capital_gain"];
        const line4g = form["0.line.4g_elected_investment_income"];
        if (line4c === undefined && line4f === undefined && line4g === undefined) return undefined;
        return sum(line4c, line4f, line4g);
      },
      "0.line.5_investment_expenses": line5,
      // MANUAL EDIT: line 6 waits while line 5 waits for its answer.
      "0.line.6_net_investment_income": (form) => {
        const line4h = form["0.line.4h_investment_income"];
        const line5Amount = form["0.line.5_investment_expenses"];
        if (line4h === undefined || line5Amount === undefined) return undefined;
        return atLeast(0, line4h - line5Amount);
      },
      // MANUAL EDIT: Part III. The carryforward is the expense that net investment income does not cover.
      "0.line.7_disallowed_interest_carryforward": (form) => {
        const line3 = form["0.line.3_total_investment_interest"];
        const line6 = form["0.line.6_net_investment_income"];
        if (line3 === undefined || line6 === undefined) return undefined;
        return atLeast(0, line3 - line6);
      },
      /*
       * MANUAL EDIT: An individual enters line 8 on Schedule A line 9. The parts
       * routed to Form 6198 line 4, Schedule E (royalties) or a non-passive
       * trade or business are not modeled.
       */
      "0.line.8_investment_interest_deduction": (form) => {
        const line3 = form["0.line.3_total_investment_interest"];
        const line6 = form["0.line.6_net_investment_income"];
        if (line3 === undefined || line6 === undefined) return undefined;
        return Math.min(line3, line6);
      },
    },

    // This SSN widget (text, maxLength 11) keeps the dashes; the 1040 comb widget strips them.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
