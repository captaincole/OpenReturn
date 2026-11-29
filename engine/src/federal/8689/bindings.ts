/*
 * Form 8689 rules: Part I from the answers (resolveInfo.ts), Parts II to IV in
 * allocation.ts, the arithmetic in lines.ts. One form per return.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import {
  compensationShare,
  line29Of,
  line30Of,
  line32Of,
  line33Of,
  line35Of,
  line36Of,
  partIVOf,
  selfEmploymentShare,
  statedLines,
  type Accessor,
  type Info,
  type Line,
} from "./allocation.js";
import { listedText, ratioBoxes, type Form8689PartI, type Form8689PartIV } from "./lines.js";
import type { Form8689 } from "./types.js";

type Bindings = FormSpec<Form8689, Info>["bindings"];
type Binding = (form: Accessor, info: Info) => number | string | Unsupported | undefined;

/* A Part I line (irs-8689-form-2025::sec::face-part-i::b01); blank without the form. */
const partI =
  (pick: (lines: Form8689PartI) => number | undefined): Binding =>
  (_, info) =>
    info.form8689PartI === undefined ? undefined : pick(info.form8689PartI);

/* A Part IV line from 41 on (::face-part-iv::b01): waits with line 36, a gap with it. */
const partIV =
  (pick: (lines: Form8689PartIV) => number | undefined): Binding =>
  (form, info) => {
    const lines = partIVOf(form, info);
    if (lines === undefined || "unsupported" in lines) return lines;
    return pick(lines);
  };

/* A Part II line with a stated answer. */
const stated =
  (pick: (lines: ReturnType<typeof statedLines>) => number | undefined): Binding =>
  (_, info) =>
    pick(statedLines(info));

/* Line 35's two boxes, from the decimal in thousandths. */
const ratioBox =
  (box: "whole" | "decimal"): Binding =>
  (form, info) => {
    const ratio: Line = line35Of(form, info);
    if (ratio === undefined || typeof ratio === "object") return ratio;
    return ratioBoxes(ratio)[box];
  };

const answer =
  (pick: (info: Info) => number | undefined): Binding =>
  (_, info) =>
    info.form8689Answers === undefined ? undefined : pick(info);

function partIBindings(): Record<string, Binding> {
  return {
    "0.line.1_wages_salaries_tips": partI((lines) => lines.line1),
    "0.line.2_taxable_interest": partI((lines) => lines.line2),
    "0.line.3_ordinary_dividends": partI((lines) => lines.line3),
    "0.line.4_taxable_refunds_local_taxes": partI((lines) => lines.line4),
    "0.line.5_alimony_received": partI((lines) => lines.line5),
    "0.line.6_business_income_loss": partI((lines) => lines.line6),
    "0.line.7_capital_gain_loss": partI((lines) => lines.line7),
    "0.line.8_other_gains_losses": partI((lines) => lines.line8),
    "0.line.9_ira_distributions": partI((lines) => lines.line9),
    "0.line.10_pensions_annuities": partI((lines) => lines.line10),
    "0.line.11_rental_royalties_pass_through": partI((lines) => lines.line11),
    "0.line.12_farm_income_loss": partI((lines) => lines.line12),
    "0.line.13_unemployment_compensation": partI((lines) => lines.line13),
    "0.line.14_social_security_benefits": partI((lines) => lines.line14),
    // "Other income. List type and amount": the kinds on the dotted line, the total in the box.
    "0.line.15_other_income_type": (_, info) => listedText(info.form8689Answers?.otherIncome),
    "0.line.15_other_income": partI((lines) => lines.line15),
    // "Add lines 1 through 15. This is your total USVI income."
    "0.line.16_total_usvi_income": partI((lines) => lines.line16),
  };
}

function partIIBindings(): Record<string, Binding> {
  return {
    "0.line.17_educator_expenses": stated((lines) => lines.line17),
    "0.line.18_reservist_artist_official_expenses": stated((lines) => lines.line18),
    "0.line.19_hsa_deduction": stated((lines) => lines.line19),
    "0.line.20_moving_expenses_armed_forces": stated((lines) => lines.line20),
    // Lines 21 to 23: Schedule 1 lines 15, 16 and 17 times the self-employment share (lines-21-through-23::b01).
    "0.line.21_deductible_se_tax": (form, info) => selfEmploymentShare(form, info, "15"),
    "0.line.22_self_employed_retirement_plans": (form, info) =>
      selfEmploymentShare(form, info, "16"),
    "0.line.23_self_employed_health_insurance": (form, info) =>
      selfEmploymentShare(form, info, "17"),
    "0.line.24_early_withdrawal_penalty": stated((lines) => lines.line24),
    // Line 25: Schedule 1 line 20 times the compensation share (line-25::b01).
    "0.line.25_ira_deduction": (form, info) => compensationShare(form, info, "20"),
    "0.line.26_student_loan_interest_deduction": stated((lines) => lines.line26),
    "0.line.29_total_adjustments": line29Of,
    // "Subtract line 29 from line 16. This is your USVI adjusted gross income."
    "0.line.30_usvi_agi": line30Of,
  };
}

function partIIIBindings(): Record<string, Binding> {
  return {
    // "Enter the amount from the total tax line on your tax return": Form 1040 line 24.
    "0.line.31_total_tax": (form) => form["form-1040.line.24"] as number | undefined,
    "0.line.32_certain_amounts": (form) => line32Of(form),
    "0.line.33_tax_after_certain_amounts": (form) => line33Of(form),
    // "Enter the amount from the adjusted gross income line on your tax return": Form 1040 line 11a.
    "0.line.34_total_agi": (form) => form["form-1040.line.11a"] as number | undefined,
    "0.line.35_usvi_ratio_whole": ratioBox("whole"),
    "0.line.35_usvi_ratio_decimal": ratioBox("decimal"),
    "0.line.36_tax_allocated_to_usvi": line36Of,
  };
}

function partIVBindings(): Record<string, Binding> {
  return {
    // Lines 37 to 40: the payments to the USVI, as stated (line-37::b01).
    "0.line.37_usvi_income_tax_withheld": answer((info) => info.form8689Answers?.incomeTaxWithheld),
    "0.line.38_estimated_tax_payments": answer(
      (info) => info.form8689Answers?.estimatedTaxPayments,
    ),
    "0.line.39_form_4868_payment": answer((info) => info.form8689Answers?.extensionPayment),
    "0.line.40_total_payments_to_usvi": answer((info) =>
      sum(
        info.form8689Answers?.incomeTaxWithheld,
        info.form8689Answers?.estimatedTaxPayments,
        info.form8689Answers?.extensionPayment,
      ),
    ),
    "0.line.41_smaller_of_36_or_40": partIV((lines) => lines.line41),
    "0.line.42_overpayment_to_usvi": partIV((lines) => lines.line42),
    "0.line.43_refunded_to_you": partIV((lines) => lines.line43),
    "0.line.44_applied_to_2026_estimated_tax": partIV((lines) => lines.line44),
    "0.line.45_amount_you_owe_usvi": partIV((lines) => lines.line45),
    "0.line.46_amount_to_pay_with_return": partIV((lines) => lines.line46),
  };
}

export function register(): void {
  defineForm<Form8689, Info>("form-8689", {
    bindings: {
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      // The lines are built from small makers, so the record's keys are strings.
      ...(partIBindings() as Bindings),
      ...(partIIBindings() as Bindings),
      ...(partIIIBindings() as Bindings),
      ...(partIVBindings() as Bindings),
    },
    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
