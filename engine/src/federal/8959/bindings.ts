/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { withLaterCopies } from "../4137/laterCopies.js";
import { withLaterForm8919Copies } from "../8919/laterCopies.js";
import { withLaterCopies as withLaterScheduleSECopies } from "../schedule-se/copies.js";
import type { Form8959FilingInfo } from "./filingInfo.js";
import {
  ADDITIONAL_MEDICARE_THRESHOLDS,
  additionalMedicareTax,
  excessMedicareWages,
} from "./lines.js";
import type { Form8959 } from "./types.js";

/* Line 21: the regular (non-Additional) Medicare tax rate on wages. */
const REGULAR_MEDICARE_TAX_RATE = 0.0145;

export function register(): void {
  defineForm<Form8959, Form8959FilingInfo>("form-8959", {
    bindings: {
      // MANUAL EDIT: no combined-name fact; concatenate first + last.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: routed to the FilingInfo slot (sum of W-2 box 5).
      "0.line.1_medicare_wages_tips": (_, info) => roundDollars(info.w2MedicareWagesTotal),
      /*
       * MANUAL EDIT: irs-8959-inst-2025::sec::line-2::b01: Form 4137 line 6, and on a
       * joint return the spouse's line 6 too. Blank when no Form 4137 files.
       */
      "0.line.2_unreported_tips": (form, info) =>
        withLaterCopies(
          form["form-4137.0.line.6_tips_subject_medicare_tax"],
          info,
          (lines) => lines.line6,
        ),
      /*
       * MANUAL EDIT: irs-8959-inst-2025::sec::line-3::b01: Form 8919 line 6, and on a
       * joint return the spouse's line 6 too. Blank when no Form 8919 files.
       */
      "0.line.3_wages_form_8919": (form, info) =>
        withLaterForm8919Copies(
          form["form-8919.0.line.6_total_wages"],
          info,
          (lines) => lines.line6,
        ),
      "0.line.4_total_medicare_wages": (form) =>
        sum(
          form["0.line.1_medicare_wages_tips"],
          form["0.line.2_unreported_tips"],
          form["0.line.3_wages_form_8919"],
        ),
      "0.line.5_filing_status_threshold_wages": (_, info) =>
        info.filingStatus ? ADDITIONAL_MEDICARE_THRESHOLDS[info.filingStatus] : undefined,
      "0.line.6_excess_medicare_wages": (form) =>
        excessMedicareWages(
          form["0.line.4_total_medicare_wages"],
          form["0.line.5_filing_status_threshold_wages"],
        ),
      // MANUAL EDIT: irs-8959-inst-2025::sec::line-7::b01: "Enter the result", so a line 6 of 0 enters 0.
      "0.line.7_additional_medicare_tax_wages": (form) =>
        additionalMedicareTax(form["0.line.6_excess_medicare_wages"]),
      /*
       * MANUAL EDIT: irs-8959-inst-2025::sec::line-8::b01: Schedule SE line 6.
       * "Combine amounts from this line if you have multiple Schedules SE": each
       * spouse's on a joint return. A loss is not considered
       * (who-must-file::b01-b02), so it enters 0. Blank when Schedule SE is not filed.
       */
      "0.line.8_self_employment_income": (form, info) => {
        const line6 = withLaterScheduleSECopies(form["schedule-se.0.line.6"], info, "0.line.6");
        return typeof line6 === "number" ? atLeast(0, line6) : undefined;
      },
      // MANUAL EDIT: Part II gates on line 8 (SE income); without Schedule SE it stays blank.
      "0.line.9_filing_status_threshold_se": (form, info) => {
        if (form["0.line.8_self_employment_income"] === undefined) return undefined;
        return info.filingStatus ? ADDITIONAL_MEDICARE_THRESHOLDS[info.filingStatus] : undefined;
      },
      "0.line.10_medicare_wages_from_line4": (form) => {
        if (form["0.line.8_self_employment_income"] === undefined) return undefined;
        return form["0.line.4_total_medicare_wages"];
      },
      "0.line.11_threshold_reduced_by_wages": (form) => {
        if (form["0.line.8_self_employment_income"] === undefined) return undefined;
        return atLeast(
          0,
          sum(
            form["0.line.9_filing_status_threshold_se"],
            form["0.line.10_medicare_wages_from_line4"] === undefined
              ? 0
              : -form["0.line.10_medicare_wages_from_line4"],
          ),
        );
      },
      "0.line.12_excess_se_income": (form) => {
        if (form["0.line.8_self_employment_income"] === undefined) return undefined;
        return atLeast(
          0,
          sum(
            form["0.line.8_self_employment_income"],
            form["0.line.11_threshold_reduced_by_wages"] === undefined
              ? 0
              : -form["0.line.11_threshold_reduced_by_wages"],
          ),
        );
      },
      // MANUAL EDIT: irs-8959-inst-2025::sec::line-13::b01, as line 7.
      "0.line.13_additional_medicare_tax_se": (form) =>
        additionalMedicareTax(form["0.line.12_excess_se_income"]),
      /*
       * Part III. "If you (and your spouse if filing a joint return) didn't have
       * RRTA compensation, skip Part III" (part-iii-additional-medicare-tax-on::b01),
       * so line 14 is blank without a railroad W-2 or a Form CT-2. Line 14 is the
       * box 14 RRTA compensation of every W-2, both spouses' on a joint return,
       * plus Form CT-2 line 2 (irs-8959-inst-2025::sec::line-14::b01), rounded once.
       */
      "0.line.14_rrta_compensation_tips": (_, info) =>
        info.railroadCompensationGap
          ? unsupported(info.railroadCompensationGap)
          : roundDollars(info.railroadCompensationTotal),
      // MANUAL EDIT: Part III gates on line 14 (RRTA compensation); a line 14 gap is a gap here too.
      "0.line.15_filing_status_threshold_rrta": (form, info) => {
        if (info.railroadCompensationGap) return unsupported(info.railroadCompensationGap);
        if (form["0.line.14_rrta_compensation_tips"] === undefined) return undefined;
        return info.filingStatus ? ADDITIONAL_MEDICARE_THRESHOLDS[info.filingStatus] : undefined;
      },
      // Line 16: line 14 less line 15, not below 0. No reduced threshold (amounts-subject-to-additional::b02).
      "0.line.16_excess_rrta_compensation": (form, info) => {
        if (info.railroadCompensationGap) return unsupported(info.railroadCompensationGap);
        const line14 = form["0.line.14_rrta_compensation_tips"];
        return line14 === undefined
          ? undefined
          : excessMedicareWages(line14, form["0.line.15_filing_status_threshold_rrta"]);
      },
      // irs-8959-inst-2025::sec::line-17::b01: "Enter the result", so a line 16 of 0 enters 0, as line 7.
      "0.line.17_additional_medicare_tax_rrta": (form, info) =>
        info.railroadCompensationGap
          ? unsupported(info.railroadCompensationGap)
          : additionalMedicareTax(form["0.line.16_excess_rrta_compensation"]),
      // MANUAL EDIT: blank when no part applies; a Part III gap is a gap in the total.
      "0.line.18_total_additional_medicare_tax": (form, info) => {
        if (info.railroadCompensationGap) return unsupported(info.railroadCompensationGap);
        const seven = form["0.line.7_additional_medicare_tax_wages"];
        const thirteen = form["0.line.13_additional_medicare_tax_se"];
        const seventeen = form["0.line.17_additional_medicare_tax_rrta"];
        if (seven === undefined && thirteen === undefined && seventeen === undefined) {
          return undefined;
        }
        return sum(seven, thirteen, seventeen);
      },
      // MANUAL EDIT: W-2 box 6 and box 12 codes B and N, rounded once (resolveInfo.ts).
      "0.line.19_medicare_tax_withheld": (_, info) => roundDollars(info.w2MedicareTaxWithheld),
      "0.line.20_medicare_wages_from_line1": (form) => form["0.line.1_medicare_wages_tips"],
      // MANUAL EDIT: Part V is blank without Medicare wages.
      "0.line.21_regular_medicare_tax_on_wages": (form) => {
        const line20 = form["0.line.20_medicare_wages_from_line1"];
        if (typeof line20 !== "number" || line20 === 0) return undefined;
        return roundDollars(line20 * REGULAR_MEDICARE_TAX_RATE);
      },
      // MANUAL EDIT: blank when line 21 is blank (no Medicare wages); -0- when 21 exceeds 19.
      "0.line.22_additional_medicare_tax_withholding_wages": (form) => {
        const line19 = form["0.line.19_medicare_tax_withheld"];
        const line21 = form["0.line.21_regular_medicare_tax_on_wages"];
        if (line19 === undefined || line21 === undefined) return undefined;
        return atLeast(0, line19 - line21);
      },
      /*
       * Line 23: "Enter the amount of Additional Medicare Tax withheld, if any,
       * reported on Form W-2, box 14", every W-2, both spouses' on a joint return,
       * plus Form CT-2 line 3 (irs-8959-inst-2025::sec::line-23::b01). With RRTA
       * compensation and none withheld it enters 0. Without RRTA compensation it
       * is blank, as Part V is without Medicare wages
       * (part-v-withholding-reconciliation::b01).
       */
      "0.line.23_additional_medicare_tax_withholding_rrta": (_, info) => {
        if (info.railroadWithholdingGap) return unsupported(info.railroadWithholdingGap);
        if (info.railroadCompensationTotal === undefined) return undefined;
        return roundDollars(sum(info.railroadAdditionalMedicareWithheld));
      },
      // MANUAL EDIT: blank when lines 22 and 23 are both blank; a line 23 gap is a gap here too.
      "0.line.24_total_additional_medicare_tax_withholding": (form, info) => {
        if (info.railroadWithholdingGap) return unsupported(info.railroadWithholdingGap);
        const twentyTwo = form["0.line.22_additional_medicare_tax_withholding_wages"];
        const twentyThree = form["0.line.23_additional_medicare_tax_withholding_rrta"];
        if (twentyTwo === undefined && twentyThree === undefined) return undefined;
        return sum(twentyTwo, twentyThree);
      },
    },

    // MANUAL EDIT: the SSN renders with dashes; this form has no comb widget.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
