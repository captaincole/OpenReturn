/*
 * Schedule I-1 (Form 5471), one copy per corporation (spec.ts). The header
 * comes from the corporation's Form 5471 copy; the lines from its part fact
 * (copies.ts, lines.ts) and the rate from conversion.ts.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { filerName, filerSsn } from "../5471/printed.js";
import type { ScheduleI1Copy } from "./copies.js";
import type { Form5471ScheduleI1FilingInfo } from "./filingInfo.js";
import type { ScheduleI1DollarLines, ScheduleI1Lines } from "./lines.js";
import type { Form5471ScheduleI1 } from "./types.js";

type Fn = BindingFn<Form5471ScheduleI1, Form5471ScheduleI1FilingInfo, keyof Form5471ScheduleI1>;
type FormBindings = Partial<{
  [K in keyof Form5471ScheduleI1]: BindingFn<Form5471ScheduleI1, Form5471ScheduleI1FilingInfo, K>;
}>;

function copyOf(info: Form5471ScheduleI1FilingInfo): ScheduleI1Copy | undefined {
  return info.form5471ScheduleI1?.[info.form5471ScheduleI1CopyIndex ?? 0];
}

/* A field of the copy: form-wide gap when attached Form 5471 is declined, else blank with no copy. */
const fromCopy =
  (pick: (copy: ScheduleI1Copy, info: Form5471ScheduleI1FilingInfo) => unknown): Fn =>
  (_, info) => {
    if (info.form5471ScheduleI1Gap !== undefined) {
      return unsupported(info.form5471ScheduleI1Gap) as never;
    }
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/* A functional currency line: blank until the answers are stated. */
const functional = (pick: (lines: ScheduleI1Lines) => number | undefined): Fn =>
  fromCopy((copy) => (copy.lines === undefined ? undefined : pick(copy.lines)));

/* The Conversion Rate column: the same rate on each line that converts (conversion.ts). */
const rate: Fn = fromCopy((copy) => {
  if (copy.lines === undefined) return undefined;
  return copy.conversion.ok ? copy.conversion.printed : unsupported(copy.conversion.gap);
});

/* A U.S. dollars line: a gap when the rate is. */
const dollars = (pick: (lines: ScheduleI1DollarLines) => number): Fn =>
  fromCopy((copy) => {
    if (copy.lines === undefined) return undefined;
    if (!copy.conversion.ok) return unsupported(copy.conversion.gap);
    return copy.dollars === undefined ? undefined : pick(copy.dollars);
  });

/* "PAS" when line 6 includes passive category income, else "GEN" (irs-5471-inst-2025::sec::schedule-i-1::b02). */
const separateCategory = (includesPassive: boolean | undefined) => {
  if (includesPassive === undefined) return undefined;
  return includesPassive ? "PAS" : "GEN";
};

// Keyed by the catalog's field ids; register() types the set once for defineForm, as Form 5471 does.
const bindings: Record<string, Fn> = {
  // The filer named on the Form 5471 copy (::schedule-i-1::b02) and the corporation's numbers ("use the reference ID number shown on Form 5471, page 1, item 1b(2)", ::instructions-for-separate-schedules::b02).
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy.corporation, info)),
  "0.header.filer_identifying_number": fromCopy((copy, info) => filerSsn(copy.corporation, info)),
  "0.header.foreign_corporation_name": fromCopy((copy) => copy.corporation.fact.name),
  "0.header.foreign_corporation_ein": fromCopy((copy) => copy.corporation.fact.ein),
  "0.header.reference_id_number": fromCopy((copy) => copy.corporation.fact.referenceId),
  "0.header.separate_category_code": fromCopy((copy) =>
    separateCategory(copy.answers?.includesPassiveCategoryIncome),
  ),
  "0.line.1_gross_income_col_functional_currency": functional((lines) => lines.line1),
  "0.line.2a_effectively_connected_income": functional((lines) => lines.line2a),
  "0.line.2b_subpart_f_income": functional((lines) => lines.line2b),
  "0.line.2c_high_tax_exception_income": functional((lines) => lines.line2c),
  "0.line.2d_related_party_dividends": functional((lines) => lines.line2d),
  "0.line.2e_foreign_oil_gas_income": functional((lines) => lines.line2e),
  "0.line.3_total_exclusions_col_functional_currency": functional((lines) => lines.line3),
  "0.line.4_gross_income_less_exclusions_col_functional_currency": functional(
    (lines) => lines.line4,
  ),
  "0.line.5_allocable_deductions_col_functional_currency": functional((lines) => lines.line5),
  "0.line.6_tested_income_loss_col_functional_currency": functional((lines) => lines.line6),
  "0.line.6_tested_income_loss_col_conversion_rate": rate,
  "0.line.6_tested_income_loss_col_us_dollars": dollars((lines) => lines.line6),
  "0.line.7_tested_foreign_income_taxes_col_functional_currency": functional(
    (lines) => lines.line7,
  ),
  "0.line.7_tested_foreign_income_taxes_col_conversion_rate": fromCopy((copy) => {
    if (copy.lines === undefined) return undefined;
    if (copy.line7Gap !== undefined) return unsupported(copy.line7Gap);
    if (copy.line7WaitsFor !== undefined) return undefined;
    if (!copy.conversion.ok) return unsupported(copy.conversion.gap);
    return copy.line7Rate ?? copy.conversion.printed;
  }),
  // A tested tax at its payment-date rate is its Schedule E dollars (paymentDateTaxes.ts).
  "0.line.7_tested_foreign_income_taxes_col_us_dollars": fromCopy((copy) => {
    if (copy.lines === undefined) return undefined;
    if (copy.line7Gap !== undefined) return unsupported(copy.line7Gap);
    if (copy.line7WaitsFor !== undefined) return undefined;
    if (!copy.conversion.ok) return unsupported(copy.conversion.gap);
    return copy.dollars === undefined ? undefined : copy.dollars.line7;
  }),
  "0.line.8_qbai_col_functional_currency": functional((lines) => lines.line8),
  "0.line.8_qbai_col_conversion_rate": rate,
  "0.line.8_qbai_col_us_dollars": dollars((lines) => lines.line8),
  "0.line.9a_interest_expense_on_line_5": functional((lines) => lines.line9a),
  "0.line.9b_qualified_interest_expense": functional((lines) => lines.line9b),
  "0.line.9c_tested_loss_qbai_amount": functional((lines) => lines.line9c),
  "0.line.9d_tested_interest_expense_col_functional_currency": functional((lines) => lines.line9d),
  "0.line.9d_tested_interest_expense_col_conversion_rate": rate,
  "0.line.9d_tested_interest_expense_col_us_dollars": dollars((lines) => lines.line9d),
  "0.line.10a_interest_income_on_line_4": functional((lines) => lines.line10a),
  "0.line.10b_qualified_interest_income": functional((lines) => lines.line10b),
  "0.line.10c_tested_interest_income_col_functional_currency": functional((lines) => lines.line10c),
  "0.line.10c_tested_interest_income_col_conversion_rate": rate,
  "0.line.10c_tested_interest_income_col_us_dollars": dollars((lines) => lines.line10c),
};

export function register(): void {
  defineForm<Form5471ScheduleI1, Form5471ScheduleI1FilingInfo>("form-5471-schedule-i-1", {
    bindings: bindings as FormBindings,
  });
}
