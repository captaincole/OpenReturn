/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { EIN, SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8866FilingInfo } from "./filingInfo.js";
import { RECOMPUTATION_YEAR } from "./lines.js";
import {
  addressLine,
  columnLine,
  DECEMBER,
  depositLine,
  entityEin,
  entityName,
  firstCopyLine,
  interestLine,
  planLine,
  RECOMPUTATION_YEAR_BEGINNING,
  RECOMPUTATION_YEAR_ENDING,
  recomputationAdjustment,
  recomputationLine3,
  recomputationTax,
  recomputationYearLine,
  totalLine,
  type Binding,
} from "./printed.js";
import type { Form8866 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form8866]: BindingFn<Form8866, Form8866FilingInfo, K> }>;

const PRIOR_COLUMNS = ["a", "b"] as const;

/*
 * MANUAL EDIT: columns (a) and (b): the year ended (irs-8866-inst-2025::sec::identifying-number::b01),
 * lines 1–6 (the form face, irs-8866-face-2025::sec::face-page-1::b02, b03; ::line-1::b01,
 * ::line-2::b01, ::lines-4-and-5::b01) and the interest of lines 7 and 8
 * (::lines-7-and-8::b01, ::applicable-interest-rates::b01; federal/8697/interest.ts).
 */
const COLUMN_BINDINGS: Record<string, Binding> = Object.fromEntries(
  PRIOR_COLUMNS.flatMap((letter, index) => [
    [`0.header.prior_year_col_${letter}_ended_month`, columnLine(index, () => DECEMBER)],
    [`0.header.prior_year_col_${letter}_ended_year`, columnLine(index, (column) => column.taxYear)],
    [
      `0.line.1_taxable_income_prior_years_col_${letter}`,
      columnLine(index, (column) => column.lines.line1),
    ],
    [
      `0.line.2_income_forecast_adjustment_col_${letter}`,
      columnLine(index, (column) => column.lines.line2),
    ],
    [
      `0.line.3_adjusted_taxable_income_col_${letter}`,
      columnLine(index, (column) => column.lines.line3),
    ],
    [
      `0.line.4_income_tax_liability_col_${letter}`,
      columnLine(index, (column) => column.lines.line4),
    ],
    [
      `0.line.5_income_tax_liability_shown_col_${letter}`,
      columnLine(index, (column) => column.lines.line5),
    ],
    [
      `0.line.6_increase_or_decrease_in_tax_col_${letter}`,
      columnLine(index, (column) => column.lines.line6),
    ],
    [`0.line.7_interest_due_col_${letter}`, interestLine(index, (column) => column.interest.due)],
    [
      `0.line.8_interest_refunded_col_${letter}`,
      interestLine(index, (column) => column.interest.refunded),
    ],
  ]),
);

/* The signature section is for a form filed separately; the engine prepares the taxpayer's own return (as Form 8697). */
const NO_PAID_PREPARER = (): undefined => undefined;

const BINDINGS: Record<string, Binding> = {
  // MANUAL EDIT: every copy names the filer and the tax year (::specific-instructions::b01, ::identifying-number::b01).
  "0.header.recomputation_year_beginning": planLine(() => RECOMPUTATION_YEAR_BEGINNING),
  "0.header.recomputation_year_ending": planLine(() => RECOMPUTATION_YEAR_ENDING),
  "0.header.name": planLine((_, info) => namesOnReturn(info)),
  // MANUAL EDIT: item A: "If you are an individual, enter your social security number" (::identifying-number::b01).
  "0.header.identifying_number": planLine((_, info) => info.taxpayerSSN),
  // MANUAL EDIT: the address only when the form is filed separately, for a refund, with the unit number after the street (::specific-instructions::b01).
  "0.header.street_address": addressLine((info) =>
    info.homeAddressLine1 && info.homeAddressApt
      ? `${info.homeAddressLine1} ${info.homeAddressApt}`
      : info.homeAddressLine1,
  ),
  "0.header.city": addressLine((info) => info.homeAddressCity),
  "0.header.state": addressLine((info) => info.homeAddressState),
  "0.header.zip": addressLine((info) => info.homeAddressZip),
  // MANUAL EDIT: item B: an individual's return; the other boxes stay unchecked.
  "0.header.taxpayer_type_individual": firstCopyLine(() => true),
  "0.header.taxpayer_type_corporation": planLine(() => undefined),
  "0.header.taxpayer_type_s_corporation": planLine(() => undefined),
  "0.header.taxpayer_type_partnership": planLine(() => undefined),
  "0.header.taxpayer_type_estate_or_trust": planLine(() => undefined),
  // MANUAL EDIT: item C, the pass-through entity that depreciated the property (the form face).
  "0.header.pass_through_entity_name": entityName,
  "0.header.pass_through_entity_ein": entityEin,
  // MANUAL EDIT: the recomputation-year column (::identifying-number::b01; the form face, lines 1–4).
  "0.header.recomputation_year_ended_month": recomputationYearLine(() => DECEMBER),
  "0.header.recomputation_year_ended_year": recomputationYearLine(() => RECOMPUTATION_YEAR),
  "0.line.1_taxable_income_prior_years_col_recomputation_year": recomputationYearLine(
    (line1) => line1,
  ),
  "0.line.2_income_forecast_adjustment_col_recomputation_year": recomputationYearLine((_, plan) =>
    recomputationAdjustment(plan),
  ),
  "0.line.3_adjusted_taxable_income_col_recomputation_year":
    recomputationYearLine(recomputationLine3),
  "0.line.4_income_tax_liability_col_recomputation_year": recomputationYearLine((_, plan) =>
    recomputationTax(plan),
  ),
  ...COLUMN_BINDINGS,
  // MANUAL EDIT: column (c), first copy only (plan.ts has line 2(c)'s DECISION).
  "0.line.2_income_forecast_adjustment_col_c": totalLine((totals) => totals.line2Total),
  "0.line.7_interest_due_col_c": totalLine((totals) => totals.dueTotal),
  "0.line.8_interest_refunded_col_c": totalLine((totals) => totals.refundTotal),
  // MANUAL EDIT: lines 9a and 10 (the form face, irs-8866-face-2025::sec::face-page-1::b03, b04).
  "0.line.9a_net_interest_refunded": totalLine((totals) => totals.net.refund),
  "0.line.9b_routing_number": depositLine((deposit) => deposit.routingNumber),
  "0.line.9c_type_checking": depositLine((deposit) =>
    deposit.accountType === "checking" ? true : undefined,
  ),
  "0.line.9c_type_savings": depositLine((deposit) =>
    deposit.accountType === "savings" ? true : undefined,
  ),
  "0.line.9d_account_number": depositLine((deposit) => deposit.accountNumber),
  "0.line.10_net_interest_owed": totalLine((totals) => totals.net.owed),
  "0.signing.preparer_self_employed": NO_PAID_PREPARER,
  "0.signing.preparer_name": NO_PAID_PREPARER,
  "0.signing.preparer_ptin": NO_PAID_PREPARER,
  "0.signing.firm_name": NO_PAID_PREPARER,
  "0.signing.firm_ein": NO_PAID_PREPARER,
  "0.signing.firm_address": NO_PAID_PREPARER,
  "0.signing.firm_phone": NO_PAID_PREPARER,
};

/* The year boxes hold the digits as written ("2025", not "2,025"). */
const asDigits = (value: unknown): string => String(value);

export function register(): void {
  defineForm<Form8866, Form8866FilingInfo>("form-8866", {
    bindings: BINDINGS as unknown as Bindings,

    formatters: {
      // The SSN and EIN widgets keep the dashes.
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.header.pass_through_entity_ein": (value) =>
        EIN.format(value as Parameters<typeof EIN.format>[0]),
      "0.header.recomputation_year_ended_month": asDigits,
      "0.header.recomputation_year_ended_year": asDigits,
      "0.header.prior_year_col_a_ended_month": asDigits,
      "0.header.prior_year_col_a_ended_year": asDigits,
      "0.header.prior_year_col_b_ended_month": asDigits,
      "0.header.prior_year_col_b_ended_year": asDigits,
    },
  });
}
