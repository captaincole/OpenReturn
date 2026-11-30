/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Form5805FilingInfo } from "./filingInfo.js";
import type { Form5805 } from "./types.js";

export function register(): void {
  defineForm<Form5805, Form5805FilingInfo>("form-5805", {
    bindings: withRdpPartnerGaps({
      // MANUAL EDIT: Part II short method. Percent lines round to the nearest dollar.
      "0.header.name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      // Line 1: 540 line 48 + 61 (AMT) + 62 (behavioral health tax).
      "1.part2.line_1": (form) => {
        const tax = form["form-540.line.48_tax_after_credits"];
        if (typeof tax !== "number") return undefined;
        return sum(
          tax,
          form["form-540.line.61_alternative_minimum_tax"],
          form["form-540.line.62_behavioral_health_services_tax"],
        );
      },
      "1.part2.line_2": (form) => {
        const value = form["1.part2.line_1"];
        return typeof value === "number" ? roundDollars(value * 0.9) : undefined;
      },
      "1.part2.line_5": (_, info) =>
        info.priorYearCaTax !== undefined && info.priorYearSafeHarborRate !== undefined
          ? roundDollars(info.priorYearCaTax * info.priorYearSafeHarborRate)
          : undefined,
      // Line 6: line 2 alone when 2025 CA AGI is $1,000,000 or more.
      "1.part2.line_6": (form) => {
        const two = form["1.part2.line_2"];
        const five = form["1.part2.line_5"];
        const caAgi = form["form-540.line.17_ca_agi"];
        if (typeof two !== "number") return undefined;
        if (typeof five !== "number" || (typeof caAgi === "number" && caAgi >= 1000000)) return two;
        return Math.min(two, five);
      },
      // Line 11: line 10 × .05028767 (FTB 5805 rate).
      "1.part2.line_11": (form) => {
        const value = form["1.part2.line_10"];
        return typeof value === "number" ? roundDollars(value * 0.05028767) : undefined;
      },
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      // 540 lines 71 + 73; estimated payments are excluded.
      "1.part2.line_3": (form) =>
        sum(
          form["form-540.line.71_ca_income_tax_withheld"],
          form["form-540.line.73_withholding_592b_593"],
        ),
      "1.part2.line_4": (form) =>
        sum(
          form["1.part2.line_1"],
          form["1.part2.line_3"] === undefined ? 0 : -form["1.part2.line_3"],
        ),
      "1.part2.line_7": (form) => sum(form["1.part2.line_3"]),
      "1.part2.line_9": (form) => sum(form["1.part2.line_7"], form["1.part2.line_8"]),
      "1.part2.line_10": (form) =>
        atLeast(
          0,
          sum(
            form["1.part2.line_6"],
            form["1.part2.line_9"] === undefined ? 0 : -form["1.part2.line_9"],
          ),
        ),
      "1.part2.line_13": (form) =>
        atLeast(
          0,
          sum(
            form["1.part2.line_11"],
            form["1.part2.line_12"] === undefined ? 0 : -form["1.part2.line_12"],
          ),
        ),
      "2.part3.line_9_col_b": (form) =>
        sum(
          form["2.part3.line_3_col_b"],
          form["2.part3.line_8_col_b"] === undefined ? 0 : -form["2.part3.line_8_col_b"],
        ),
      "2.part3.line_9_col_c": (form) =>
        sum(
          form["2.part3.line_3_col_c"],
          form["2.part3.line_8_col_c"] === undefined ? 0 : -form["2.part3.line_8_col_c"],
        ),
      "2.part3.line_9_col_d": (form) =>
        sum(
          form["2.part3.line_3_col_d"],
          form["2.part3.line_8_col_d"] === undefined ? 0 : -form["2.part3.line_8_col_d"],
        ),
      // Form 540 line 32 goes in every column.
      "2.part3.line_11_col_a": (form) => sum(form["form-540.line.32_exemption_credits"]),
      "2.part3.line_11_col_b": (form) => sum(form["form-540.line.32_exemption_credits"]),
      "2.part3.line_11_col_c": (form) => sum(form["form-540.line.32_exemption_credits"]),
      "2.part3.line_11_col_d": (form) => sum(form["form-540.line.32_exemption_credits"]),
      "2.part3.line_12_col_a": (form) =>
        sum(
          form["2.part3.line_10_col_a"],
          form["2.part3.line_11_col_a"] === undefined ? 0 : -form["2.part3.line_11_col_a"],
        ),
      "2.part3.line_12_col_b": (form) =>
        sum(
          form["2.part3.line_10_col_b"],
          form["2.part3.line_11_col_b"] === undefined ? 0 : -form["2.part3.line_11_col_b"],
        ),
      "2.part3.line_12_col_c": (form) =>
        sum(
          form["2.part3.line_10_col_c"],
          form["2.part3.line_11_col_c"] === undefined ? 0 : -form["2.part3.line_11_col_c"],
        ),
      "2.part3.line_12_col_d": (form) =>
        sum(
          form["2.part3.line_10_col_d"],
          form["2.part3.line_11_col_d"] === undefined ? 0 : -form["2.part3.line_11_col_d"],
        ),
      "3.part3.line_14a_col_a": (form) =>
        atLeast(
          0,
          sum(
            form["2.part3.line_12_col_a"],
            form["2.part3.line_13_col_a"] === undefined ? 0 : -form["2.part3.line_13_col_a"],
          ),
        ),
      "3.part3.line_14a_col_b": (form) =>
        atLeast(
          0,
          sum(
            form["2.part3.line_12_col_b"],
            form["2.part3.line_13_col_b"] === undefined ? 0 : -form["2.part3.line_13_col_b"],
          ),
        ),
      "3.part3.line_14a_col_c": (form) =>
        atLeast(
          0,
          sum(
            form["2.part3.line_12_col_c"],
            form["2.part3.line_13_col_c"] === undefined ? 0 : -form["2.part3.line_13_col_c"],
          ),
        ),
      "3.part3.line_14a_col_d": (form) =>
        atLeast(
          0,
          sum(
            form["2.part3.line_12_col_d"],
            form["2.part3.line_13_col_d"] === undefined ? 0 : -form["2.part3.line_13_col_d"],
          ),
        ),
      // Col (d) only: 540 line 61 (AMT) + 62 (BHST).
      "3.part3.line_14b_col_d": (form) =>
        sum(
          form["form-540.line.61_alternative_minimum_tax"],
          form["form-540.line.62_behavioral_health_services_tax"],
        ),
      "3.part3.line_14c_col_a": (form) =>
        sum(form["3.part3.line_14a_col_a"], form["3.part3.line_14b_col_a"]),
      "3.part3.line_14c_col_b": (form) =>
        sum(form["3.part3.line_14a_col_b"], form["3.part3.line_14b_col_b"]),
      "3.part3.line_14c_col_c": (form) =>
        sum(form["3.part3.line_14a_col_c"], form["3.part3.line_14b_col_c"]),
      "3.part3.line_14c_col_d": (form) =>
        sum(form["3.part3.line_14a_col_d"], form["3.part3.line_14b_col_d"]),
      "3.part3.line_17_col_b": (form) => sum(form["3.part3.line_23_col_a"]),
      "3.part3.line_17_col_c": (form) =>
        sum(form["3.part3.line_23_col_a"], form["3.part3.line_23_col_b"]),
      "3.part3.line_17_col_d": (form) =>
        sum(
          form["3.part3.line_23_col_a"],
          form["3.part3.line_23_col_b"],
          form["3.part3.line_23_col_c"],
        ),
      "3.part3.line_18_col_a": (form) => atLeast(0, sum(form["3.part3.line_16_col_a"])),
      "3.part3.line_18_col_b": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_16_col_b"],
            form["3.part3.line_17_col_b"] === undefined ? 0 : -form["3.part3.line_17_col_b"],
          ),
        ),
      "3.part3.line_18_col_c": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_16_col_c"],
            form["3.part3.line_17_col_c"] === undefined ? 0 : -form["3.part3.line_17_col_c"],
          ),
        ),
      "3.part3.line_18_col_d": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_16_col_d"],
            form["3.part3.line_17_col_d"] === undefined ? 0 : -form["3.part3.line_17_col_d"],
          ),
        ),
      // The form tells filers to enter 0 in column (c).
      "3.part3.line_19_col_c": () => 0,
      "3.part3.line_20_col_b": (form) => sum(form["3.part3.line_22_col_a"]),
      "3.part3.line_20_col_c": (form) => sum(form["3.part3.line_22_col_b"]),
      "3.part3.line_20_col_d": (form) => sum(form["3.part3.line_22_col_c"]),
      "3.part3.line_21_col_a": (form) => sum(form["3.part3.line_19_col_a"]),
      "3.part3.line_21_col_b": (form) =>
        sum(form["3.part3.line_19_col_b"], form["3.part3.line_20_col_b"]),
      "3.part3.line_21_col_c": (form) =>
        sum(form["3.part3.line_19_col_c"], form["3.part3.line_20_col_c"]),
      "3.part3.line_21_col_d": (form) =>
        sum(form["3.part3.line_19_col_d"], form["3.part3.line_20_col_d"]),
      "3.part3.line_22_col_a": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_21_col_a"],
            form["3.part3.line_18_col_a"] === undefined ? 0 : -form["3.part3.line_18_col_a"],
          ),
        ),
      "3.part3.line_22_col_b": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_21_col_b"],
            form["3.part3.line_18_col_b"] === undefined ? 0 : -form["3.part3.line_18_col_b"],
          ),
        ),
      "3.part3.line_22_col_c": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_21_col_c"],
            form["3.part3.line_18_col_c"] === undefined ? 0 : -form["3.part3.line_18_col_c"],
          ),
        ),
      "3.part3.line_22_col_d": (form) =>
        atLeast(
          0,
          sum(
            form["3.part3.line_21_col_d"],
            form["3.part3.line_18_col_d"] === undefined ? 0 : -form["3.part3.line_18_col_d"],
          ),
        ),
      // Line 23 = lesser of line 18 or 21, computed as line 21 − line 22.
      "3.part3.line_23_col_a": (form) =>
        sum(
          form["3.part3.line_21_col_a"],
          form["3.part3.line_22_col_a"] === undefined ? 0 : -form["3.part3.line_22_col_a"],
        ),
      "3.part3.line_23_col_b": (form) =>
        sum(
          form["3.part3.line_21_col_b"],
          form["3.part3.line_22_col_b"] === undefined ? 0 : -form["3.part3.line_22_col_b"],
        ),
      "3.part3.line_23_col_c": (form) =>
        sum(
          form["3.part3.line_21_col_c"],
          form["3.part3.line_22_col_c"] === undefined ? 0 : -form["3.part3.line_22_col_c"],
        ),
    }),

    unsupported: {
      "0.part1.line_1_waiver_requested":
        "No penalty-waiver scenario or decision yet (casualty/disaster or retirement/disability waiver).",
      "0.part1.line_1_explanation_1":
        "Waiver explanation text only applies to waiver requests, which aren't modeled yet.",
      "0.part1.line_1_explanation_2":
        "Waiver explanation text only applies to waiver requests, which aren't modeled yet.",
      "0.part1.line_2_annualized_income_method":
        "No annualized-income-installment-method scenario or decision yet.",
      "0.part1.line_3_uneven_withholding":
        "No decision or facts for per-period dates of actual CA withholding; withholding is treated as paid evenly by default.",
      "0.part1.line_3_withholding_apr_15":
        "Per-period actual withholding amounts aren't captured; W-2 facts give only annual box 17 totals.",
      "0.part1.line_3_withholding_jun_15":
        "Per-period actual withholding amounts aren't captured; W-2 facts give only annual box 17 totals.",
      "0.part1.line_3_withholding_sep_15":
        "Per-period actual withholding amounts aren't captured; W-2 facts give only annual box 17 totals.",
      "0.part1.line_3_withholding_jan_15":
        "No per-period (dated) withholding facts ingested; uneven-withholding scenario not modeled yet.",
      "0.part1.line_4_death_within_two_years":
        "Estates/trusts (Form 541) filers not modeled; individual 540 filers only.",
      "1.part2.line_12":
        "Needs the date the underpayment was paid (days before 4/15/2026); no payment-date fact is ingested yet.",
      "2.part3.line_1_col_a":
        "Annualized income installment method not modeled; no per-period CA AGI facts are ingested.",
      "2.part3.line_1_col_b":
        "Annualized income installment method not modeled; no per-period CA AGI facts are ingested.",
      "2.part3.line_1_col_c":
        "Annualized income installment method not modeled; no per-period CA AGI facts are ingested.",
      "2.part3.line_1_col_d":
        "Annualized income installment method (Part III) not modeled; left blank to match columns a–c rather than filling only the full-year column.",
      "2.part3.line_4_col_a":
        "Annualized income installment method not modeled; no per-period itemized deduction facts.",
      "2.part3.line_4_col_b":
        "Annualized income installment method not modeled; no per-period itemized deduction facts.",
      "2.part3.line_4_col_c":
        "Annualized income installment method not modeled; no per-period itemized deduction facts.",
      "2.part3.line_4_col_d":
        "Annualized income installment method not modeled; no per-period itemized deduction facts.",
      "2.part3.line_6_col_d":
        "Part III annualized income installment method not modeled; line 5 annualization factor and per-period itemized deductions are not in inventory/facts.",
      "2.part3.line_7_col_a":
        "Part III annualized income installment method not modeled; Part III stays blank unless line 2 (annualized method) is Yes, and we have no scenario for that.",
      "2.part3.line_7_col_b":
        "Part III annualized income installment method not modeled; Part III stays blank unless line 2 (annualized method) is Yes, and we have no scenario for that.",
      "2.part3.line_7_col_c":
        "Part III annualized income installment method not modeled; Part III stays blank unless line 2 (annualized method) is Yes, and we have no scenario for that.",
      "2.part3.line_7_col_d":
        "Part III annualized income installment method not modeled; Part III stays blank unless line 2 (annualized method) is Yes, and we have no scenario for that.",
      "2.part3.line_8_col_a":
        "Annualized income installment method not modeled; also needs a max(line 6, line 7) operation that the rule library doesn't have.",
      "2.part3.line_8_col_b":
        "Annualized income installment method not modeled; also needs a max(line 6, line 7) operation that the rule library doesn't have.",
      "2.part3.line_8_col_c":
        "Annualized income installment method not modeled; also needs a max(line 6, line 7) operation that the rule library doesn't have.",
      "2.part3.line_8_col_d":
        "Annualized income installment method not modeled; also needs a max(line 6, line 7) operation that the rule library doesn't have.",
      "2.part3.line_9_col_a":
        "Part III annualized income installment method not modeled; per-period CA AGI (line 1) has no fact source, so line 3 minus line 8 can't be computed meaningfully.",
      "3.part3.line_14b_col_a":
        "Period-annualized AMT/behavioral health tax for 1/1–3/31 requires per-period income facts; annualized income installment method not modeled.",
      "3.part3.line_14b_col_b":
        "Period-annualized AMT/behavioral health tax for 1/1–5/31 requires per-period income facts; annualized income installment method not modeled.",
      "3.part3.line_14b_col_c":
        "Period-annualized AMT/behavioral health tax for 1/1–8/31 requires per-period income facts; annualized income installment method not modeled.",
      "1.part2.line_8":
        "confidence=medium: Total 2025 estimated payments from Form 540 line 72. Line 72 may also include extension or other payments.",
      "2.part3.line_3_col_a":
        "confidence=medium: Annualized income = period AGI × 4 for column (a); source is unsupported, so this comes out 0.",
      "2.part3.line_3_col_b": "confidence=medium: Line 1 col (b) × fixed annualization factor 2.4.",
      "2.part3.line_3_col_c": "confidence=medium: Line 1 col (c) × fixed annualization factor 1.5.",
      "2.part3.line_3_col_d": "confidence=medium: Line 1 col (d) × annualization factor 1.",
      "2.part3.line_6_col_a": "confidence=medium: Line 4 col (a) × fixed annualization factor 4.",
      "2.part3.line_6_col_b": "confidence=medium: Line 4 col (b) × fixed annualization factor 2.4.",
      "2.part3.line_6_col_c": "confidence=medium: Line 4 col (c) × fixed annualization factor 1.5.",
      "2.part3.line_10_col_a":
        "confidence=medium: CA tax table on annualized taxable income from line 9 col (a); FTB 3803 tax and over-$100k rate-schedule path not modeled.",
      "2.part3.line_10_col_b":
        "confidence=medium: CA tax table on annualized taxable income from line 9 col (b); FTB 3803 tax and over-$100k rate-schedule path not modeled.",
      "2.part3.line_10_col_c":
        "confidence=medium: CA tax table on annualized taxable income from line 9 col (c); FTB 3803 tax and over-$100k rate-schedule path not modeled.",
      "2.part3.line_10_col_d":
        "confidence=medium: CA tax table on annualized taxable income from line 9 col (d); FTB 3803 tax and over-$100k rate-schedule path not modeled.",
      "2.part3.line_13_col_a":
        "confidence=medium: Total credits from Form 540 line 47, entered in each column.",
      "2.part3.line_13_col_b":
        "confidence=medium: Total credits from Form 540 line 47, entered in each column.",
      "2.part3.line_13_col_c":
        "confidence=medium: Total credits from Form 540 line 47, entered in each column.",
      "2.part3.line_13_col_d":
        "confidence=medium: Total credits from Form 540 line 47, entered in each column.",
      "3.part3.line_16_col_a":
        "confidence=medium: Line 14c col (a) × 22.5% (line 15 fixed annualization percentage).",
      "3.part3.line_16_col_b":
        "confidence=medium: Line 14c col (b) × 45% (line 15 fixed annualization percentage).",
      "3.part3.line_16_col_c":
        "confidence=medium: Line 14c col (c) × 67.5% (line 15 fixed annualization percentage).",
      "3.part3.line_16_col_d":
        "confidence=medium: Line 14c col (d) × 90% (line 15 fixed annualization percentage).",
      "3.part3.line_19_col_a":
        "confidence=medium: Line 19 col (a) = 30% of Part II line 6 (sign used as the 0.30 multiplier).",
      "3.part3.line_19_col_b":
        "confidence=medium: Line 19 col (b) = 40% of Part II line 6 (sign used as the 0.40 multiplier).",
      "3.part3.line_19_col_d":
        "confidence=medium: Line 19 col (d) = 30% of Part II line 6 (sign used as the 0.30 multiplier).",
      "3.part3.line_23_col_d":
        "confidence=medium: Lesser of line 18 and line 21 for column (d), computed as line 21 minus line 22 (line 22 is line 21 − line 18 floored at 0).",
    },
  });
}
