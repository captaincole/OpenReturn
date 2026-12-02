/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { hsaAbsorbedPriorExcess } from "../5329/receivers.js";
import { archerSpouseSelfOnly, files8853, form8853Total } from "../8853/results.js";
import type { Form8889FilingInfo } from "./filingInfo.js";
import type { Form8889 } from "./types.js";

const NO_FORM_8853 = "No Archer MSA / Form 8853 scenario or ingestion yet.";

export function register(): void {
  defineForm<Form8889, Form8889FilingInfo>("form-8889", {
    bindings: {
      // MANUAL EDIT: header name and lines 1–3, 9, 14a and 15 read the HSA slots.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.line.1_self_only_coverage": (_, info) =>
        info.hsaCoverageType === "self-only" ? true : undefined,
      "0.line.1_family_coverage": (_, info) =>
        info.hsaCoverageType === "family" ? true : undefined,
      "0.line.2_hsa_contributions": (_, info) => roundDollars(info.hsaOwnContributions),
      /*
       * MANUAL EDIT: 2025 limits, prorated by months of coverage. The last-month rule is not modeled.
       * Age 55 or older at year end adds $1,000 a month-share, unless married with family
       * coverage: that amount goes on line 7 (irs-8889-inst-2025::sec::line-3::b02, rule 6;
       * irs-8889-inst-2025::sec::line-3::b03; irs-8889-inst-2025::sec::start-here::b01).
       */
      "0.line.3_annual_hsa_contribution_limit": (_, info) => {
        if (!info.hsaCoverageType || info.hsaCoverageMonths === undefined) return undefined;
        if (info.taxpayerAge55AtYearEnd === undefined) return undefined;
        const family = info.hsaCoverageType === "family";
        const married =
          info.filingStatus === "married_filing_jointly" ||
          info.filingStatus === "married_filing_separately";
        const additional = info.taxpayerAge55AtYearEnd && !(married && family) ? 1000 : 0;
        const annual = (family ? 8550 : 4300) + additional;
        return roundDollars((annual * info.hsaCoverageMonths) / 12);
      },
      // The spouse split for family coverage is not modeled.
      "0.line.6_adjusted_limit_separate_hsa": (form) => form["0.line.5_subtract_line4_from_line3"],
      "0.line.9_employer_contributions": (_, info) => roundDollars(info.hsaEmployerContributions),
      /*
       * MANUAL EDIT: plus the prior-year excess this year's room absorbs: "Also
       * include on your 2025 Form 8889, line 13, the smaller of: Form 5329,
       * line 43; or The excess, if any, of Form 5329, line 42, over Form 5329,
       * line 44" (irs-5329-inst-2025::sec::line-43::b01). The taxpayer's Form
       * 5329 is its first copy.
       */
      "0.line.13_hsa_deduction": (form) => {
        const own = form["0.line.2_hsa_contributions"];
        const room = form["0.line.12_subtract_line11_from_line8"];
        return typeof own === "number" && typeof room === "number"
          ? Math.min(own, room) + hsaAbsorbedPriorExcess(form)
          : undefined;
      },
      /*
       * MANUAL EDIT: line 4 = "Amount you and your employer contributed to your Archer MSAs
       * for 2025 from Form 8853, lines 1 and 2", and the spouse's Archer MSAs only "If you or
       * your spouse had family coverage under an HDHP" (the 8889 form;
       * irs-pub-969-2025::sec::limit-on-contributions::b06). This form is the taxpayer's, so
       * the spouse's self-only Archer MSA with a self-only HSA reduces nothing.
       */
      "0.line.4_archer_msa_contributions": (_, info) => {
        if (!files8853(info)) return unsupported(NO_FORM_8853);
        if (archerSpouseSelfOnly(info) && info.hsaCoverageType === "self-only") return 0;
        return form8853Total(info, [
          "0.line.1_employer_contributions",
          "0.line.2_archer_msa_contributions",
        ]);
      },
      "0.line.14a_total_distributions": (_, info) => roundDollars(info.hsaDistributionsTotal),
      // MANUAL EDIT: the stated rollover and timely excess withdrawal (irs-8889-inst-2025::sec::line-14b::b01).
      "0.line.14b_distributions_rolled_over": (_, info) =>
        roundDollars(info.hsaRolledOverOrExcessWithdrawn),
      "0.line.15_qualified_medical_expenses": (form, info) =>
        info.hsaDistributionsAllQualified === true
          ? form["0.line.14c_subtract_14b_from_14a"]
          : undefined,
      // Assumes the taxpayer is the account beneficiary (single filer).
      "0.header.hsa_beneficiary_ssn": (_, info) => info.taxpayerSSN,
      "0.line.5_subtract_line4_from_line3": (form) =>
        sum(
          form["0.line.3_annual_hsa_contribution_limit"],
          form["0.line.4_archer_msa_contributions"] === undefined
            ? 0
            : -form["0.line.4_archer_msa_contributions"],
        ),
      "0.line.8_add_lines_6_and_7": (form) =>
        sum(
          form["0.line.6_adjusted_limit_separate_hsa"],
          form["0.line.7_additional_contribution_age_55"],
        ),
      "0.line.11_add_lines_9_and_10": (form) =>
        sum(
          form["0.line.9_employer_contributions"],
          form["0.line.10_qualified_hsa_funding_distributions"],
        ),
      "0.line.12_subtract_line11_from_line8": (form) =>
        atLeast(
          0,
          sum(
            form["0.line.8_add_lines_6_and_7"],
            form["0.line.11_add_lines_9_and_10"] === undefined
              ? 0
              : -form["0.line.11_add_lines_9_and_10"],
          ),
        ),
      "0.line.14c_subtract_14b_from_14a": (form) =>
        sum(
          form["0.line.14a_total_distributions"],
          form["0.line.14b_distributions_rolled_over"] === undefined
            ? 0
            : -form["0.line.14b_distributions_rolled_over"],
        ),
      "0.line.16_taxable_hsa_distributions": (form) =>
        atLeast(
          0,
          sum(
            form["0.line.14c_subtract_14b_from_14a"],
            form["0.line.15_qualified_medical_expenses"] === undefined
              ? 0
              : -form["0.line.15_qualified_medical_expenses"],
          ),
        ),
      "0.line.20_total_income": (form) =>
        sum(
          form["0.line.18_last_month_rule"],
          form["0.line.19_qualified_hsa_funding_distribution"],
        ),
    },

    unsupported: {
      "0.line.7_additional_contribution_age_55":
        "Only a married filer 55 or older with family coverage uses line 7 (the others add $1,000 on line 3); the spouse's coverage is not modeled.",
      "0.line.10_qualified_hsa_funding_distributions":
        "No IRA-to-HSA qualified funding distribution scenario or fact ingestion yet.",
      "0.line.17a_exception_to_additional_tax":
        "No facts for death/disability/age-65 exceptions on HSA distributions yet.",
      "0.line.17b_additional_20pct_tax":
        "Requires 20% multiplication of line 16 net of exception amounts; no multiply rule or non-qualified-distribution scenario yet.",
      "0.line.18_last_month_rule":
        "No scenario for failing the last-month-rule testing period; needs prior-year contribution recomputation.",
      "0.line.19_qualified_hsa_funding_distribution":
        "Only applies when taxpayer fails testing period after an IRA-to-HSA funding distribution; no such scenario or facts yet.",
      "0.line.21_additional_tax_10pct":
        "Requires 10% multiply of line 20; no multiply rule and no testing-period-failure scenario yet.",
    },
  });
}
