/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { withLaterCopies } from "../4137/laterCopies.js";
import { boxOf, entryAmount, entryTypes, schedule2Line } from "../4255/schedule2.js";
import { additionalMedicareGap, otherTaxesGap, selfEmploymentTaxGap } from "../4563/receivers.js";
import { schedule2Line8 } from "../5329/taxTotals.js";
import { amtGap } from "../6251/foreignTaxCredit.js";
import { recaptureTaxForSchedule2 as lowIncomeHousingRecaptureTax } from "../8611/results.js";
import { recaptureTaxForSchedule2 } from "../8828/results.js";
import { files8853, form8853Total } from "../8853/results.js";
import { line17nFromLookBackForms } from "../8866/results.js";
import { totalOverCopies } from "../8889/results.js";
import { withLaterForm8919Copies } from "../8919/laterCopies.js";
import { totalOver } from "../8936/credit.js";
import { form8962RepaymentWaits } from "../8962/results.js";
import { line20From965A } from "../965-a/receivers.js";
import { householdEmploymentTaxes } from "../schedule-h/results.js";
import { withLaterCopies as withLaterScheduleSECopies } from "../schedule-se/copies.js";
import type { Schedule2FilingInfo } from "./filingInfo.js";
import {
  form8621Line,
  line17aEntries,
  line17zEntries,
  listAmount,
  listTypes,
} from "./listLines.js";
import { lineFourGap, ownBindings } from "./ownBindings.js";
import type { Schedule2 } from "./types.js";
import { otherTaxesWait } from "./waits.js";

/* Blank, not 0, when every line is blank, as on the paper form. */
const total = (...values: unknown[]): number | undefined =>
  values.every((value) => value === undefined) ? undefined : sum(...values);

export function register(): void {
  defineForm<Schedule2, Schedule2FilingInfo>("schedule-2", {
    bindings: {
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: irs-1040-inst-2025::sec::line-1a-2::b01: Form 8962 line 29; blank when 8962 is not filed.
      "0.line.1a_excess_aptc_repayment": (form) =>
        total(form["form-8962.0.line.29_excess_advance_ptc_repayment"]),
      /*
       * MANUAL EDIT: Schedule A (Form 8936) line 4a of each vehicle whose credit
       * went to the dealer and that line 8a or 8d (1b), 13a or 13c (1c) rules out
       * (irs-1040-inst-2025::sec::line-1b-2::b01, line-1c-2::b01).
       */
      "0.line.1b_new_clean_vehicle_credit_repayment": (form, info) =>
        totalOver(form, info, (outcome) =>
          outcome.kind === "repay" && outcome.schedule2Line === "1b" ? outcome.amount : undefined,
        ),
      "0.line.1c_previously_owned_clean_vehicle_credit_repayment": (form, info) =>
        totalOver(form, info, (outcome) =>
          outcome.kind === "repay" && outcome.schedule2Line === "1c" ? outcome.amount : undefined,
        ),
      /*
       * MANUAL EDIT: lines 1d, 1e, 1f and 1y take Form 4255's column (q) amounts
       * (irs-1040-inst-2025::sec::line-1d-2::b01, ::line-1e-2::b01, ::line-1f-2::b01,
       * ::line-1y::b01; federal/4255/schedule2.ts). Blank without Form 4255.
       */
      "0.line.1d_recapture_net_epe_form4255": (_, info) =>
        schedule2Line(info, (amounts) => amounts.line1d),
      "0.line.1e_ep_checkbox_line1a": (_, info) => schedule2Line(info, boxOf("line1eBoxes", "1a")),
      "0.line.1e_ep_checkbox_line1c": (_, info) => schedule2Line(info, boxOf("line1eBoxes", "1c")),
      "0.line.1e_ep_checkbox_line1d": (_, info) => schedule2Line(info, boxOf("line1eBoxes", "1d")),
      "0.line.1e_ep_checkbox_line2a": (_, info) => schedule2Line(info, boxOf("line1eBoxes", "2a")),
      "0.line.1e_excessive_payments_epe_amount": (_, info) =>
        schedule2Line(info, (amounts) => amounts.line1e),
      "0.line.1f_20pct_ep_checkbox_line1a": (_, info) =>
        schedule2Line(info, boxOf("line1fBoxes", "1a")),
      "0.line.1f_20pct_ep_checkbox_line1c": (_, info) =>
        schedule2Line(info, boxOf("line1fBoxes", "1c")),
      "0.line.1f_20pct_ep_checkbox_line1d": (_, info) =>
        schedule2Line(info, boxOf("line1fBoxes", "1d")),
      "0.line.1f_20pct_ep_checkbox_line2a": (_, info) =>
        schedule2Line(info, boxOf("line1fBoxes", "2a")),
      "0.line.1f_20pct_ep_amount": (_, info) => schedule2Line(info, (amounts) => amounts.line1f),
      "0.line.1y_other_additions_description": (_, info) =>
        entryTypes(
          info,
          (amounts) => amounts.line1y,
          () => undefined,
        ),
      "0.line.1y_other_additions_amount": (_, info) =>
        entryAmount(
          info,
          (amounts) => amounts.line1y,
          () => undefined,
        ),
      "0.line.1z_total_lines_1a_through_1y": (form, info) =>
        form8962RepaymentWaits(form, info)
          ? undefined
          : total(
              form["0.line.1a_excess_aptc_repayment"],
              form["0.line.1b_new_clean_vehicle_credit_repayment"],
              form["0.line.1c_previously_owned_clean_vehicle_credit_repayment"],
              form["0.line.1d_recapture_net_epe_form4255"],
              form["0.line.1e_excessive_payments_epe_amount"],
              form["0.line.1f_20pct_ep_amount"],
              form["0.line.1y_other_additions_amount"],
            ),
      /*
       * MANUAL EDIT: irs-1040-inst-2025::sec::line-2::b01: Form 6251 line 11, its -0- too.
       * A gap on line 11 is a gap here and on line 3, not a blank (amtGap).
       */
      "0.line.2_alternative_minimum_tax": (form, info) =>
        amtGap(form, info) ?? total(form["form-6251.0.line.11_amt"]),
      "0.line.3_total_lines_1z_and_2": (form, info) =>
        amtGap(form, info) ??
        (form8962RepaymentWaits(form, info)
          ? undefined
          : total(
              form["0.line.1z_total_lines_1a_through_1y"],
              form["0.line.2_alternative_minimum_tax"],
            )),
      /*
       * MANUAL EDIT: irs-1040-inst-2025::sec::line-4-3::b01: Schedule SE line 12.
       * A gap when Form 4563 excludes self-employment income (federal/4563/receivers.ts),
       * or when a notary's fees sit next to a Schedule SE that files (ownBindings.ts).
       * On a joint return where both spouses file a Schedule SE, "Enter the
       * combined SE tax on Schedule 2 (Form 1040), line 4"
       * (irs-1040sse-inst-2025::sec::joint-returns::b01): line 12 of each copy.
       */
      "0.line.4_self_employment_tax": (form, info) =>
        lineFourGap(info) ??
        selfEmploymentTaxGap(info) ??
        withLaterScheduleSECopies(form["schedule-se.0.line.12"], info, "0.line.12"),
      /*
       * MANUAL EDIT: irs-1040-inst-2025::sec::line-5-2::b01: "the total of any taxes
       * from Form 4137", line 13 of each spouse's form. Blank when no Form 4137 files.
       */
      "0.line.5_ss_medicare_tax_unreported_tips": (form, info) =>
        withLaterCopies(
          form["form-4137.0.line.13_total_tax_unreported_tips"],
          info,
          (lines) => lines.line13,
        ),
      /*
       * MANUAL EDIT: irs-1040-inst-2025::sec::line-6::b01: "Include on line 6 the
       * amount from line 13 of Form 8919", each spouse's form. Blank when none files.
       */
      "0.line.6_uncollected_ss_medicare_tax_wages": (form, info) =>
        withLaterForm8919Copies(
          form["form-8919.0.line.13_total_uncollected_tax"],
          info,
          (lines) => lines.line13,
        ),
      "0.line.7_total_additional_ss_medicare_tax": (form) =>
        total(
          form["0.line.5_ss_medicare_tax_unreported_tips"],
          form["0.line.6_uncollected_ss_medicare_tax_wages"],
        ),
      // Schedule H line 8 (line 9 No) or line 26 (Part III) (federal/schedule-h/results.ts).
      "0.line.9_household_employment_taxes": (form) => householdEmploymentTaxes(form),
      // MANUAL EDIT: a gap when Form 4563's W-2AS Medicare wages pass the threshold (federal/4563/receivers.ts).
      "0.line.11_additional_medicare_tax": (form, info) =>
        additionalMedicareGap(info) ??
        total(form["form-8959.0.line.18_total_additional_medicare_tax"]),
      "0.line.12_net_investment_income_tax": (form) => total(form["form-8960.0.line.17"]),
      /*
       * MANUAL EDIT: line 8 is the tax of every part of each person's Form 5329,
       * the combined tax on a joint return (irs-5329-inst-2025::sec::specific-instructions::b01).
       * With no Form 5329 (code 1 alone), it is "the taxable amount of the
       * distribution by 10%" (irs-1040-inst-2025::sec::line-8::b01–b02). Blank
       * with nothing to add, and while an answer waits (federal/5329/taxTotals.ts).
       */
      "0.line.8_additional_tax_iras_tax_favored_accounts": (form, info) =>
        schedule2Line8(form, info),
      // irs-1040-inst-2025::sec::line-8::b02: "check the box on line 8 to indicate that you don't have to file Form 5329".
      "0.line.8_ira_tax_favored_accounts_not_required": (_, info) =>
        info.earlyDistributionTaxWithoutForm === true ? true : undefined,
      // MANUAL EDIT: line 16 is Form 8611 line 14, every copy (irs-1040-inst-2025::sec::line-16-3::b01).
      "0.line.16_recapture_low_income_housing_credit": (_, info) =>
        lowIncomeHousingRecaptureTax(info),
      /*
       * MANUAL EDIT: line 17a lists Form 4255's column (r) recaptures
       * (irs-1040-inst-2025::sec::line-17a::b01, ::identify-as-eccfr::b01) and the
       * stated Form 8882 recapture; a Form 8874 recapture is a gap (listLines.ts).
       * Line 19 is line 1d column (l).
       */
      "1.line.17a_recapture_other_credits_description": (_, info) =>
        listTypes(line17aEntries(info)),
      "1.line.17a_recapture_other_credits_amount": (_, info) => listAmount(line17aEntries(info)),
      "1.line.19_recapture_net_epe_form4255_line1d": (_, info) =>
        schedule2Line(info, (amounts) => amounts.line19),
      // MANUAL EDIT: line 17b is Form 8828 line 23 (irs-1040-inst-2025::sec::line-17b::b01).
      "1.line.17b_recapture_federal_mortgage_subsidy": (form, info) =>
        recaptureTaxForSchedule2(form, info),
      // MANUAL EDIT: Form 8889 lines 17b and 21 of each spouse's form (federal/8889/results.ts).
      "1.line.17c_additional_tax_hsa_distributions": (_, info) =>
        totalOverCopies(info, "0.line.17b_additional_20pct_tax"),
      "1.line.17d_additional_tax_hsa_ineligible_individual": (_, info) =>
        totalOverCopies(info, "0.line.21_additional_tax_10pct"),
      /*
       * MANUAL EDIT: lines 17e and 17f = Form 8853 lines 9b and 13b (irs-1040-inst-2025::sec::line-17e::b01,
       * ::line-17f::b01). Blank without Form 8853.
       */
      "1.line.17e_additional_tax_archer_msa_distributions": (_, info) =>
        files8853(info) ? form8853Total(info, ["0.line.9b_additional_20_tax"]) : undefined,
      "1.line.17f_additional_tax_medicare_advantage_msa_distributions": (_, info) =>
        files8853(info) ? form8853Total(info, ["0.line.13b_additional_50_tax"]) : undefined,
      /*
       * MANUAL EDIT: line 17p is Form 8621 line 16f of every fund, line 17q its
       * line 24 (irs-8621-inst-2025::sec::line-16f::b02, ::line-24::b01;
       * irs-1040-inst-2025::sec::line-17p::b01). Line 17z takes its line 23 as
       * "1294DT" (irs-8621-inst-2025::sec::line-23::b01).
       */
      /*
       * MANUAL EDIT: line 17l is Form 4970 line 28 ("Include the amount from this
       * line on Schedule 2 (Form 1040), line 17l", irs-4970-form-2025::sec::line-28::b01;
       * irs-1040-inst-2025::sec::line-17l::b01). Blank with no Form 4970.
       */
      "1.line.17l_tax_accumulation_distribution_trusts": (_, info) =>
        info.form4970TaxGap !== undefined ? unsupported(info.form4970TaxGap) : info.form4970Tax,
      /*
       * MANUAL EDIT: line 17n is Form 8697 Part I line 10 or Part II line 11
       * (irs-8697-inst-2025::sec::filing-instructions::b01), plus Form 8866 line 10
       * (irs-8866-inst-2025::sec::change-of-taxpayer::b02; irs-1040-inst-2025::sec::line-17n::b01).
       * Blank when neither form files (federal/8866/results.ts names a gap there).
       */
      "1.line.17n_lookback_interest_section_167g_460b": (_, info) =>
        info.mustFile?.["form-8697"]?.value === true || info.mustFile?.["form-8866"]?.value === true
          ? line17nFromLookBackForms(info)
          : undefined,
      "1.line.17p_interest_form8621_line16f_section_1291_fund": (_, info) =>
        form8621Line(info, (amounts) => amounts.section1291Interest),
      "1.line.17q_interest_form8621_line24": (_, info) =>
        form8621Line(info, (amounts) => amounts.deferredTaxInterest),
      // MANUAL EDIT: line 17z's types and amounts (listLines.ts).
      "1.line.17z_other_taxes_amount": (form, info) => listAmount(line17zEntries(form, info)),
      "1.line.17z_other_taxes_description": (form, info) => listTypes(line17zEntries(form, info)),
      // MANUAL EDIT: blank while line 17h waits for its interest: the total would count it as 0.
      "1.line.18_total_additional_taxes": (form, info) =>
        info.schedule2StatedLines?.line17hWaits === true
          ? undefined
          : total(
              form["1.line.17a_recapture_other_credits_amount"],
              form["1.line.17b_recapture_federal_mortgage_subsidy"],
              form["1.line.17c_additional_tax_hsa_distributions"],
              form["1.line.17d_additional_tax_hsa_ineligible_individual"],
              form["1.line.17e_additional_tax_archer_msa_distributions"],
              form["1.line.17f_additional_tax_medicare_advantage_msa_distributions"],
              form["1.line.17g_recapture_charitable_contribution_fractional_interest"],
              form["1.line.17h_income_nonqualified_deferred_compensation_409a"],
              form["1.line.17i_compensation_nonqualified_deferred_compensation_457a"],
              form["1.line.17j_section_72m5_excess_benefits_tax"],
              form["1.line.17k_golden_parachute_payments"],
              form["1.line.17l_tax_accumulation_distribution_trusts"],
              form["1.line.17m_excise_tax_insider_stock_compensation_expatriated_corp"],
              form["1.line.17n_lookback_interest_section_167g_460b"],
              form["1.line.17o_tax_non_effectively_connected_income_nonresident_alien"],
              form["1.line.17p_interest_form8621_line16f_section_1291_fund"],
              form["1.line.17q_interest_form8621_line24"],
              form["1.line.17z_other_taxes_amount"],
            ),
      /*
       * Blank while Schedule H's line 26 waits: the total would count it as 0.
       * Line 10 has no field in the inventory.
       */
      /*
       * MANUAL EDIT: line 20 = Form 965-A Part II Totals, column (k), the installments paid
       * for 2025 (federal/965-a/receivers.ts). Not part of line 21. Blank with no Form 965-A.
       */
      "1.line.20_section_965_net_tax_liability_installment": (_, info) => {
        const received = line20From965A(info);
        return received === "none" ? undefined : received;
      },
      /*
       * MANUAL EDIT: blank while Schedule H's line 26, line 14 or 15 (an
       * installment sale's answer, installmentInterest.ts) or line 17h waits:
       * the total would count it as 0.
       */
      "1.line.21_total_other_taxes": (form, info) =>
        otherTaxesWait(form, info)
          ? undefined
          : (lineFourGap(info) ??
            otherTaxesGap(info) ??
            total(
              form["0.line.4_self_employment_tax"],
              form["0.line.7_total_additional_ss_medicare_tax"],
              form["0.line.8_additional_tax_iras_tax_favored_accounts"],
              form["0.line.9_household_employment_taxes"],
              form["0.line.11_additional_medicare_tax"],
              form["0.line.12_net_investment_income_tax"],
              form["0.line.13_uncollected_ss_medicare_rrta_tax_w2"],
              form["0.line.14_interest_tax_installment_residential_lots"],
              form["0.line.15_interest_deferred_tax_installment_sales"],
              form["0.line.16_recapture_low_income_housing_credit"],
              form["1.line.18_total_additional_taxes"],
              form["1.line.19_recapture_net_epe_form4255_line1d"],
            )),
      ...ownBindings,
    },
  });
}
