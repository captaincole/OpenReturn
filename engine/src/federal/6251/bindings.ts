/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import { ISO_SOLD_IN_YEAR_UNSUPPORTED } from "../../isoSpread.js";
import { atLeast, formatDollars, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { files2555 } from "../2555/results.js";
import { withForm8814 } from "../8814/totals.js";
import { excessInclusionFloor } from "../schedule-e/excessInclusion.js";
import {
  line2b,
  line2d,
  line2e,
  line2f,
  line2h,
  line2j,
  line2k,
  line2l,
  line2m,
  line2n,
  line2o,
  line2p,
  line2q,
  line2r,
  line2s,
  line2t,
  line3,
  partIGap,
  partILines,
  partIWaits,
  type AmtInfo,
} from "./adjustments.js";
import { figureGap, line10Of, line11Of, line8Of, line9Of } from "./foreignTaxCredit.js";
import { completesPartIII } from "./partIII.js";
import { partIII, type PartIIILines } from "./partIIILines.js";
import { amtTaxAtRates, exemptionAmount, withMfsAddOn } from "./rates.js";
import type { Form6251 } from "./types.js";

type Form = FormAccessor<Form6251>;

const AMT_FOREIGN_EARNED_INCOME =
  "Form 2555 files: line 7 comes from the Foreign Earned Income Tax Worksheet in the Instructions for Form 6251, which the engine does not figure.";

/* An adjustment line prints only when there is an amount to adjust. */
const nonZeroOrBlank = (value: number | undefined): number | undefined =>
  value === undefined || value === 0 ? undefined : value;

/*
 * MANUAL EDIT: line 8 of the AMT Form 4952
 * (irs-6251-inst-2025::sec::line-2c-investment-interest::b01–b03). Line 2 is last
 * year's AMT carryover, taken as 0 when the regular one is 0; line 3 adds it
 * to the regular line 1. Line 4a adds line 2g; the line 1 interest on private
 * activity bonds, the refigured gains (line 2k) and line 5 have no facts, so those
 * lines match the regular form, and line 4g keeps the regular election (it is
 * within 4b + 4e). Undefined while either carryover is unstated.
 */
function amtInvestmentInterestDeduction(form: Form, info: AmtInfo): number | undefined {
  const regularLine2 = numberOrBlank(form["form-4952.0.line.2_disallowed_prior_year_interest"]);
  const line2 =
    roundDollars(info.amtDisallowedInterestCarryover) ?? (regularLine2 === 0 ? 0 : undefined);
  if (line2 === undefined) return undefined;
  const line3 = sum(form["form-4952.0.line.1_investment_interest_paid"], line2);
  const line4h = sum(
    form["form-4952.0.line.4h_investment_income"],
    form["0.line.2g_private_activity_bond_interest"],
  );
  const line6 = atLeast(0, line4h - sum(form["form-4952.0.line.5_investment_expenses"]));
  return Math.min(line3, line6);
}

/* Line 2c either waits on an input or has its amount (blank when it does not apply). */
type Line2cOutcome = { waits: true } | { waits: false; amount: number | undefined };

/*
 * MANUAL EDIT: irs-6251-inst-2025::sec::line-2c-investment-interest::b03: regular
 * Form 4952 line 8 less AMT line 8, negative when the AMT amount is larger. A filer
 * who does not itemize enters nothing unless Schedule E reports investment interest
 * (::b03); the engine sends Form 4952 line 8 only to Schedule A line 9, so such a
 * filer has none. No regular Form 4952 means no AMT one. With both, the line waits
 * while either Form 4952's line 8 is still waiting on an input.
 */
function line2cOutcome(form: Form, info: AmtInfo): Line2cOutcome {
  if (info.itemizesDeductions !== true || info.mustFile?.["form-4952"]?.value !== true) {
    return { waits: false, amount: undefined };
  }
  const regularLine8 = numberOrBlank(form["form-4952.0.line.8_investment_interest_deduction"]);
  const amtLine8 = amtInvestmentInterestDeduction(form, info);
  if (regularLine8 === undefined || amtLine8 === undefined) return { waits: true };
  return { waits: false, amount: nonZeroOrBlank(roundDollars(regularLine8 - amtLine8)) };
}

/*
 * MANUAL EDIT: combine lines 1b through 3 (each negative line holds its own sign), then
 * the MFS add-on (irs-6251-inst-2025::sec::line-4-alternative-minimum-taxable-income::b01).
 * A gap among lines 1b to 3 is a gap here; blank while line 2c, 2j or 2t waits (sum()
 * would count it as 0). MANUAL EDIT: the REMIC floor, after the MFS add-on: "the
 * amount you enter on line 4 may not be less than the amount on Schedule E, line 38,
 * column (c)" (irs-6251-inst-2025::sec::special-rule-for-holders-of-a-residual-interest-in-a::b01).
 */
export function line4(form: Form, info: AmtInfo): number | Unsupported | undefined {
  const gap = partIGap(info);
  if (gap) return gap;
  const line1b = numberOrBlank(form["0.line.1b_taxable_income_start"]);
  if (line1b === undefined || line2cOutcome(form, info).waits || partIWaits(info)) return undefined;
  const combined = sum(...partILines().map((line) => form[line]));
  const amti =
    info.filingStatus === undefined ? combined : withMfsAddOn(combined, info.filingStatus);
  const floor = excessInclusionFloor(info);
  if (floor === "waits") return undefined;
  return floor === undefined ? amti : atLeast(floor, amti);
}

/*
 * MANUAL EDIT: a zero line 6 enters -0- on lines 7, 9 and 11. Part III's filers
 * enter line 40; all others tax line 6 at the AMT rates. With Form 2555, line 7
 * comes from the Foreign Earned Income Tax Worksheet, which the engine does not
 * figure (irs-6251-inst-2025::sec::line-7::b01). A gap in Part I or Part III is a gap here.
 */
export function line7(form: Form, info: AmtInfo): number | Unsupported | undefined {
  const gap = figureGap(form, info);
  if (gap) return gap;
  const line6 = numberOrBlank(form["0.line.6_amti_less_exemption"]);
  if (line6 === undefined || info.filingStatus === undefined) return undefined;
  if (line6 === 0) return 0;
  // MANUAL EDIT: with Form 2555, "use the Foreign Earned Income Tax Worksheet in the Instructions for Form 6251" (irs-2555-inst-2025::sec::figuring-tax-on-income-not-excluded::b01).
  if (files2555(info)) return unsupported(AMT_FOREIGN_EARNED_INCOME);
  return completesPartIII(form)
    ? partIII(form, info).line40
    : amtTaxAtRates(line6, info.filingStatus);
}

/* Line 6: line 4 less the exemption, at least 0. */
export function line6(form: Form, info: AmtInfo): number | Unsupported | undefined {
  const gap = partIGap(info);
  if (gap) return gap;
  const line4Value = numberOrBlank(form["0.line.4_alternative_minimum_taxable_income"]);
  if (line4Value === undefined || info.filingStatus === undefined) return undefined;
  return atLeast(0, line4Value - exemptionAmount(line4Value, info.filingStatus));
}

/* Part I's bindings: lines 1a to 6. */
function partIBindings() {
  return {
    // MANUAL EDIT: "Name(s) shown on Form 1040": both spouses on a joint return.
    "0.header.taxpayer_name": (_: Form, info: AmtInfo) => {
      if (!info.taxpayerFirstName || !info.taxpayerLastName) return undefined;
      const taxpayer = `${info.taxpayerFirstName} ${info.taxpayerLastName}`;
      const joint = info.filingStatus === "married_filing_jointly";
      return joint && info.spouseFirstName && info.spouseLastName
        ? `${taxpayer} and ${info.spouseFirstName} ${info.spouseLastName}`
        : taxpayer;
    },
    "0.header.ssn": (_: Form, info: AmtInfo) => info.taxpayerSSN,
    // MANUAL EDIT: irs-6251-inst-2025::sec::line-1a::b01. No Schedule 1-A subtracts nothing.
    "0.line.1a_deductions_less_schedule_1a": (form: Form) => {
      const line14 = numberOrBlank(form["form-1040.line.14"]);
      if (line14 === undefined) return undefined;
      const seniorDeduction =
        numberOrBlank(form["schedule-1-a.1.line.37_enhanced_senior_deduction"]) ?? 0;
      return line14 - seniorDeduction;
    },
    // MANUAL EDIT: irs-6251-inst-2025::sec::line-1b::b01: a negative result stays negative.
    "0.line.1b_taxable_income_start": (form: Form) => {
      const agi = numberOrBlank(form["form-1040.line.11b"]);
      const line1a = numberOrBlank(form["0.line.1a_deductions_less_schedule_1a"]);
      return agi === undefined || line1a === undefined ? undefined : agi - line1a;
    },
    /*
     * MANUAL EDIT: irs-6251-inst-2025::sec::line-2a-taxes::b01. An itemizer adds back
     * Schedule A line 7 "except any generation-skipping transfer taxes on income
     * distributions" (the stated part of line 6, absent: none); a standard-deduction
     * filer adds back line 12e. Schedule A filed just for the increased standard
     * deduction enters zero (line 3 takes the standard deduction), and the line
     * waits while Form 4684's totals do. Schedule A filed for California only does
     * not itemize here. The gate matches 1040 line 12e: no decision means the
     * standard deduction. Form 1040-NR is not modeled.
     */
    "0.line.2a_taxes_or_standard_deduction": (form: Form, info: AmtInfo) => {
      if (info.increasedStandardDeduction !== false) {
        return info.increasedStandardDeduction === true ? 0 : undefined;
      }
      if (info.itemizesDeductions !== true) return numberOrBlank(form["form-1040.line.12e"]);
      const line7 = numberOrBlank(form["schedule-a.0.line.7_total_taxes"]);
      const transferTax = roundDollars(info.amtAdjustments?.gstTaxOnIncomeDistributions);
      return line7 === undefined ? undefined : line7 - (transferTax ?? 0);
    },
    // MANUAL EDIT: lines 2b, 2d, 2e, 2f, 2h, 2j to 2t and 3 (adjustments.ts).
    "0.line.2b_tax_refund": (form: Form, info: AmtInfo) => line2b(form, info),
    // MANUAL EDIT: see line2cOutcome; a waiting line stays blank.
    "0.line.2c_investment_interest_expense": (form: Form, info: AmtInfo) => {
      const outcome = line2cOutcome(form, info);
      return outcome.waits ? undefined : outcome.amount;
    },
    "0.line.2d_depletion": (_: Form, info: AmtInfo) => line2d(info),
    "0.line.2e_net_operating_loss_deduction": (form: Form, info: AmtInfo) => line2e(form, info),
    "0.line.2f_alternative_tax_nol_deduction": (form: Form, info: AmtInfo) => line2f(form, info),
    /*
     * MANUAL EDIT: irs-6251-inst-2025::sec::line-2g-interest-from-private-activity-bonds::b01–b02.
     * 1099-INT box 9 plus 1099-DIV box 13, and the private activity bond part of
     * each Form 8814 line 1b (::b02). KNOWN GAP: no fact holds a deduction
     * allocable to that interest, so nothing reduces it.
     */
    "0.line.2g_private_activity_bond_interest": (_: Form, info: AmtInfo) => {
      const childInterest = withForm8814(
        info.form8814Totals,
        0,
        (figured) => figured.privateActivityBondInterest,
      );
      if (typeof childInterest !== "number") return childInterest;
      const interest = roundDollars(sum(info.privateActivityBondInterest, childInterest));
      return interest !== undefined && interest > 0 ? interest : undefined;
    },
    "0.line.2h_qualified_small_business_stock": () => line2h(),
    /*
     * MANUAL EDIT: irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01–b02.
     * The fact is the spread on stock not sold by year end: a same-year sale needs no adjustment.
     */
    "0.line.2i_incentive_stock_options": (_: Form, info: AmtInfo) => {
      if (info.isoSharesSoldInYear) return unsupported(ISO_SOLD_IN_YEAR_UNSUPPORTED);
      const spread = roundDollars(info.isoExerciseSpread);
      return spread !== undefined && spread > 0 ? spread : undefined;
    },
    "0.line.2j_estates_and_trusts": (_: Form, info: AmtInfo) => line2j(info),
    "0.line.2k_disposition_of_property": (_: Form, info: AmtInfo) => line2k(info),
    "0.line.2l_post_1986_depreciation": (_: Form, info: AmtInfo) => line2l(info),
    "0.line.2m_passive_activities": (_: Form, info: AmtInfo) => line2m(info),
    "0.line.2n_loss_limitations": (_: Form, info: AmtInfo) => line2n(info),
    "0.line.2o_circulation_costs": (_: Form, info: AmtInfo) => line2o(info),
    "0.line.2p_long_term_contracts": (_: Form, info: AmtInfo) => line2p(info),
    "0.line.2q_mining_costs": (_: Form, info: AmtInfo) => line2q(info),
    "0.line.2r_research_experimental_costs": (_: Form, info: AmtInfo) => line2r(info),
    "0.line.2s_pre_1987_installment_sales": (_: Form, info: AmtInfo) => line2s(info),
    "0.line.2t_intangible_drilling_costs": (form: Form, info: AmtInfo) => line2t(form, info),
    "0.line.3_other_adjustments": (_: Form, info: AmtInfo) => line3(info),
    "0.line.4_alternative_minimum_taxable_income": line4,
    // MANUAL EDIT: a zero exemption leaves line 5 blank; line 6 then takes line 4.
    "0.line.5_exemption": (form: Form, info: AmtInfo) => {
      const gap = partIGap(info);
      if (gap) return gap;
      const line4Value = numberOrBlank(form["0.line.4_alternative_minimum_taxable_income"]);
      if (line4Value === undefined || info.filingStatus === undefined) return undefined;
      return nonZeroOrBlank(exemptionAmount(line4Value, info.filingStatus));
    },
    "0.line.6_amti_less_exemption": line6,
  };
}

/* Part II's bindings: lines 7 to 11. */
function partIIBindings() {
  return {
    "0.line.7_tax_on_line_6": line7,
    // MANUAL EDIT: lines 8–11 with the regular foreign tax credit (foreignTaxCredit.ts).
    "0.line.8_amt_foreign_tax_credit": (form: Form, info: AmtInfo) => line8Of(form, info),
    "0.line.9_tentative_minimum_tax": (form: Form, info: AmtInfo) =>
      figureGap(form, info) ?? line9Of(form, info),
    "0.line.10_regular_tax_less_credits": (form: Form, info: AmtInfo) => line10Of(form, info),
    "0.line.11_amt": (form: Form, info: AmtInfo) => figureGap(form, info) ?? line11Of(form, info),
  };
}

type Lines = PartIIILines;
const partIIILine =
  (line: keyof Lines) =>
  (form: Form, info: AmtInfo): Lines[keyof Lines] =>
    partIII(form, info)[line];

/* Part III's bindings: lines 12 to 40, each from the one figure of Part III (partIIILines.ts). */
function partIIIBindings() {
  return {
    "1.line.12_amount_from_line_6": partIIILine("line12"),
    "1.line.13_qualified_dividends_gain_amount": partIIILine("line13"),
    "1.line.14_schedule_d_line_19": partIIILine("line14"),
    "1.line.15_adjusted_net_capital_gain": partIIILine("line15"),
    "1.line.16_smaller_line_12_or_15": partIIILine("line16"),
    "1.line.17_line_12_minus_16": partIIILine("line17"),
    "1.line.18_tax_on_line_17": partIIILine("line18"),
    "1.line.19_zero_rate_threshold": partIIILine("line19"),
    "1.line.20_regular_tax_taxable_income": partIIILine("line20"),
    "1.line.21_line_19_minus_20": partIIILine("line21"),
    "1.line.22_smaller_line_12_or_13": partIIILine("line22"),
    "1.line.23_amount_taxed_at_zero": partIIILine("line23"),
    "1.line.24_line_22_minus_23": partIIILine("line24"),
    "1.line.25_fifteen_rate_threshold": partIIILine("line25"),
    "1.line.26_amount_from_line_21": partIIILine("line26"),
    "1.line.27_regular_tax_taxable_income": partIIILine("line27"),
    "1.line.28_add_lines_26_27": partIIILine("line28"),
    "1.line.29_line_25_minus_28": partIIILine("line29"),
    "1.line.30_smaller_line_24_or_29": partIIILine("line30"),
    "1.line.31_tax_at_fifteen_percent": partIIILine("line31"),
    "1.line.32_add_lines_23_30": partIIILine("line32"),
    "1.line.33_line_22_minus_32": partIIILine("line33"),
    "1.line.34_tax_at_twenty_percent": partIIILine("line34"),
    "1.line.35_add_lines_17_32_33": partIIILine("line35"),
    "1.line.36_line_12_minus_35": partIIILine("line36"),
    "1.line.37_tax_at_twenty_five_percent": partIIILine("line37"),
    "1.line.38_add_lines_18_31_34_37": partIIILine("line38"),
    "1.line.39_tax_on_line_12": partIIILine("line39"),
    "1.line.40_smaller_line_38_or_39": partIIILine("line40"),
  };
}

/*
 * MANUAL EDIT: lines 2b, 2f and 2s print inside the form's "( )": the value stays
 * negative for line 4, and the box shows its size; a trailing space keeps the
 * last digit clear of the printed ")".
 */
const inParentheses = (value: unknown): string =>
  `${formatDollars(Math.abs(numberOrBlank(value) ?? 0))} `;

export function register(): void {
  defineForm<Form6251, AmtInfo>("form-6251", {
    bindings: {
      ...partIBindings(),
      ...partIIBindings(),
      ...partIIIBindings(),
    },

    // MANUAL EDIT: the SSN renders with dashes; this form has no comb widget.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.line.2b_tax_refund": inParentheses,
      "0.line.2f_alternative_tax_nol_deduction": inParentheses,
      "0.line.2s_pre_1987_installment_sales": inParentheses,
    },
  });
}
