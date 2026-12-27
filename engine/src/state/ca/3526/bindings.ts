/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../../defineForm.js";
import { netCapitalGainFromDispositions } from "../../../federal/4952/lines.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { californiaNetCapitalGain, californiaNetGain } from "./dispositions.js";
import {
  federalElectedNetCapitalGain,
  federalInvestmentInterestDeduction,
} from "./federalLines.js";
import type { Form3526FilingInfo } from "./filingInfo.js";
import type { Form3526 } from "./types.js";

/*
 * ca-3526-inst-2025::sec::specific-line-instructions::b01: "California law for
 * the investment interest expense deduction follows federal law." The answers
 * are the Form 4952 answers unless California's differ; the disposition lines
 * start from federal Schedule D and add California's differences
 * (dispositions.ts). California has no qualified-dividend split (federal lines
 * 4b, 4c, 4g), so the form's line 4 differs from the federal one.
 */
export function register(): void {
  defineForm<Form3526, Form3526FilingInfo>("form-3526", {
    bindings: withRdpPartnerGaps("form-3526", {
      // ca-3526-inst-2025::sec::face-page-1::b01: "Name(s) as shown on tax return". No combined-name fact; first + last.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      // A nine-digit widget (maxLength 9): the SSN as digits, no formatter.
      "0.header.ssn_itin_fein": (_, info) => info.taxpayerSSN,
      /*
       * ca-3526-inst-2025::sec::line-1::b01: "the investment interest paid or
       * accrued during the taxable year"; ::line-1::b02: not "Interest expense
       * related to tax-exempt interest income under R&TC Section 17280".
       * California's own amount when the taxpayer states one, else the federal line 1.
       */
      "0.line.1_investment_interest_paid": (_, info) =>
        roundDollars(info.caInvestmentInterestPaid ?? info.investmentInterestPaid),
      // ca-3526-inst-2025::sec::face-page-1::b01: "from 2024 form FTB 3526, line 7. If zero or less, enter 0".
      "0.line.2_disallowed_prior_year_interest": (_, info) =>
        info.caDisallowedInterestCarryover === undefined
          ? undefined
          : atLeast(0, roundDollars(info.caDisallowedInterestCarryover)),
      // ca-3526-inst-2025::sec::face-page-1::b01: "Add line 1 and line 2." Blank, not 0, when both are blank.
      "0.line.3_total_investment_interest": (form) =>
        sumOrBlank(
          form["0.line.1_investment_interest_paid"],
          form["0.line.2_disallowed_prior_year_interest"],
        ),
      /*
       * ca-3526-inst-2025::sec::line-4a::b01: "gross income from property held
       * for investment ... from interest, dividends, annuities, and royalties".
       * MANUAL EDIT: California's own amount (income.ts): 1099-INT box 1 and
       * ordinary dividends, the K-1s' interest, dividends and trust portfolio
       * income, portfolio royalties, and the stated Schedule CA line 2
       * differences; U.S. obligation interest (box 3) is not California income.
       * A nonqualified annuity has no fact that tells it apart from a pension.
       */
      "0.line.4a_gross_investment_income": (_, info) =>
        info.caGrossInvestmentIncomeGap === undefined
          ? roundDollars(info.caGrossInvestmentIncome)
          : unsupported(info.caGrossInvestmentIncomeGap),
      /*
       * ca-3526-inst-2025::sec::line-4b::b01: "the excess of total gains over
       * total losses from the disposition of property held for investment ...
       * include capital gain distributions from mutual funds": federal line 4d's
       * net gain with California's differences (dispositions.ts), a net loss as 0.
       */
      "0.line.4b_net_gain_investment_property": (form, info) =>
        californiaNetGain(form, info.caCapitalDifference),
      /*
       * ca-3526-inst-2025::sec::line-4c::b01: "the excess of your net long-term
       * capital gain over net short-term capital loss", capped at line 4b as
       * federal line 4e is; figured here so the line stands when Form 4952 does not file.
       */
      "0.line.4c_net_capital_gain_investment_property": (form, info) => {
        const line4b = form["0.line.4b_net_gain_investment_property"];
        if (line4b === undefined) return undefined;
        const federal = netCapitalGainFromDispositions(form);
        return californiaNetCapitalGain(form, info.caCapitalDifference, line4b, federal);
      },
      // ca-3526-inst-2025::sec::face-page-1::b01: "Subtract line 4c from line 4b. If zero or less, enter 0".
      "0.line.4d_net_gain_less_capital_gain": (form) => {
        const line4b = form["0.line.4b_net_gain_investment_property"];
        const line4c = form["0.line.4c_net_capital_gain_investment_property"];
        if (line4b === undefined || line4c === undefined) return undefined;
        return atLeast(0, line4b - line4c);
      },
      /*
       * ca-3526-inst-2025::sec::line-4e::b01: a separate California election,
       * "all or part of the amount on line 4c, but not more than the amount on
       * line 4b". MANUAL EDIT: with no separate California election the federal
       * one stands: "A proper election filed with the Internal Revenue Service
       * ... shall be deemed to be a proper election for purposes of this part"
       * (ca-rtc-2025::sec::s17024.5::e-1), and "a separate election" obtains
       * other treatment (::e-3-A). Its net capital gain part is federal line 4g
       * up to line 4e (irs-4952-form-2025::sec::line-4g::b03: "attributable first
       * to net capital gain"). Blank when nothing is elected.
       */
      "0.line.4e_elected_net_capital_gain": (form, info) => {
        const elected = info.caElectedNetCapitalGain ?? federalElectedNetCapitalGain(form);
        if (elected === undefined || elected <= 0) return undefined;
        const line4b = form["0.line.4b_net_gain_investment_property"];
        const line4c = form["0.line.4c_net_capital_gain_investment_property"];
        if (line4b === undefined || line4c === undefined) return undefined;
        return Math.min(roundDollars(elected), line4c, line4b);
      },
      // ca-3526-inst-2025::sec::face-page-1::b01: "Add line 4a, line 4d, and line 4e".
      "0.line.4f_investment_income": (form) =>
        sumOrBlank(
          form["0.line.4a_gross_investment_income"],
          form["0.line.4d_net_gain_less_capital_gain"],
          form["0.line.4e_elected_net_capital_gain"],
        ),
      /*
       * ca-3526-inst-2025::sec::line-5::b01: "allowed deductions, other than
       * interest expense, directly connected with the production of investment
       * income"; ca-3526-inst-2025::sec::line-5::b02: "the smaller of either the
       * investment expenses included on Schedule CA (540), Part II, line 21 ...
       * or the total on ... line 25" (the 2% floor), and expenses "on a form or
       * schedule other than federal Schedule A". MANUAL EDIT: the Form 4952
       * answer (depreciation, depletion, K-1 expenses), the Schedule E expenses
       * of portfolio royalties (income.ts), and that smaller amount. Line 21 is
       * blank (no fees deducted) without Part II; with fees on it, line 25 is
       * waited for. Line 21 holds only the stated investment fees today; if it
       * ever carries other expenses, read the investment part, not the whole line.
       */
      "0.line.5_investment_expenses": (form, info) => {
        if (info.caRoyaltyExpensesGap !== undefined) return unsupported(info.caRoyaltyExpensesGap);
        if (info.investmentExpenses === undefined || info.caRoyaltyExpenses === undefined) {
          return undefined;
        }
        const fees = numberOrBlank(form["schedule-ca.5.page2.job_expenses_21_amount"]) ?? 0;
        const line25 = numberOrBlank(form["schedule-ca.5.page2.job_expenses_25_net"]);
        if (fees > 0 && line25 === undefined) return undefined;
        const allowedFees = Math.min(fees, line25 ?? 0);
        return roundDollars(sum(info.investmentExpenses, info.caRoyaltyExpenses, allowedFees));
      },
      /*
       * ca-3526-inst-2025::sec::face-page-1::b01: "Subtract line 5 from line 4f."
       * MANUAL EDIT: floored at 0 as federal line 6 ("If zero or less, enter
       * -0-"), which California follows (specific-line-instructions::b01).
       */
      "0.line.6_net_investment_income": (form) => {
        const line4f = form["0.line.4f_investment_income"];
        const line5 = form["0.line.5_investment_expenses"];
        if (line4f === undefined || line5 === undefined) return undefined;
        return atLeast(0, line4f - line5);
      },
      // ca-3526-inst-2025::sec::face-page-1::b02: "Subtract line 6 from line 3. If zero or less, enter 0".
      "0.line.7_disallowed_interest_carryforward": (form) => {
        const line3 = form["0.line.3_total_investment_interest"];
        const line6 = form["0.line.6_net_investment_income"];
        if (line3 === undefined || line6 === undefined) return undefined;
        return atLeast(0, line3 - line6);
      },
      /*
       * ca-3526-inst-2025::sec::face-page-1::b02: "the smaller of line 3 or
       * line 6". The at-risk reduction (line-8::b01, Form 6198) is not modeled.
       */
      "0.line.8_investment_interest_deduction": (form) => {
        const line3 = form["0.line.3_total_investment_interest"];
        const line6 = form["0.line.6_net_investment_income"];
        if (line3 === undefined || line6 === undefined) return undefined;
        return Math.min(line3, line6);
      },
      // ca-3526-inst-2025::sec::face-page-1::b02: "the amount from federal Form 4952, line 8".
      "0.line.9_federal_4952_line_8": (form, info) =>
        federalInvestmentInterestDeduction(form, info),
      /*
       * ca-3526-inst-2025::sec::line-10::b01: "the difference between the
       * deduction allowed by California and federal law": the larger less the
       * smaller. Schedule CA Part II line 9 takes it in column C when line 8 is
       * more, column B when line 9 is more.
       */
      "0.line.10_california_adjustment": (form) => {
        const line8 = form["0.line.8_investment_interest_deduction"];
        const line9 = form["0.line.9_federal_4952_line_8"];
        if (line8 === undefined || line9 === undefined) return undefined;
        return Math.max(line8, line9) - Math.min(line8, line9);
      },
    }),
  });
}
