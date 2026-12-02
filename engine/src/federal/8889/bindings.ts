/*
 * Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:.
 *
 * MANUAL EDIT: every line is figured in results.ts from the holder of the copy
 * being evaluated (one Form 8889 for each spouse with an HSA,
 * irs-8889-inst-2025::sec::specific-instructions::b01), so the receiving
 * lines of Schedules 1 and 2 add the same values over every copy.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import type { Form8889FilingInfo } from "./filingInfo.js";
import { line13OfCopy } from "./priorExcess.js";
import { linesOfCopy } from "./results.js";
import type { Form8889 } from "./types.js";

type Bindings = { [K in keyof Form8889]: BindingFn<Form8889, Form8889FilingInfo, K> };

const line =
  <K extends keyof Form8889>(field: K): BindingFn<Form8889, Form8889FilingInfo, K> =>
  (_, info) =>
    linesOfCopy(info)[field] as ReturnType<BindingFn<Form8889, Form8889FilingInfo, K>>;

const FIELDS: ReadonlyArray<keyof Form8889> = [
  "0.header.taxpayer_name",
  "0.header.hsa_beneficiary_ssn",
  "0.line.1_self_only_coverage",
  "0.line.1_family_coverage",
  "0.line.2_hsa_contributions",
  "0.line.3_annual_hsa_contribution_limit",
  "0.line.4_archer_msa_contributions",
  "0.line.5_subtract_line4_from_line3",
  "0.line.6_adjusted_limit_separate_hsa",
  "0.line.7_additional_contribution_age_55",
  "0.line.8_add_lines_6_and_7",
  "0.line.9_employer_contributions",
  "0.line.10_qualified_hsa_funding_distributions",
  "0.line.11_add_lines_9_and_10",
  "0.line.12_subtract_line11_from_line8",
  "0.line.13_hsa_deduction",
  "0.line.14a_total_distributions",
  "0.line.14b_distributions_rolled_over",
  "0.line.14c_subtract_14b_from_14a",
  "0.line.15_qualified_medical_expenses",
  "0.line.16_taxable_hsa_distributions",
  "0.line.17a_exception_to_additional_tax",
  "0.line.17b_additional_20pct_tax",
  "0.line.18_last_month_rule",
  "0.line.19_qualified_hsa_funding_distribution",
  "0.line.20_total_income",
  "0.line.21_additional_tax_10pct",
];

export function register(): void {
  defineForm<Form8889, Form8889FilingInfo>("form-8889", {
    bindings: {
      ...(Object.fromEntries(FIELDS.map((field) => [field, line(field)])) as Bindings),
      // MANUAL EDIT: plus the prior-year excess Form 5329 line 43 absorbs (priorExcess.ts).
      "0.line.13_hsa_deduction": (form, info) => line13OfCopy(form, info),
    },
    unsupported: {},
  });
}
